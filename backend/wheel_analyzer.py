#!/usr/bin/env python3
"""
Wheel Strategy Analyzer
Analyzes options chains for the wheel strategy:
  Sell Puts → Get Assigned → Sell Covered Calls → Repeat

Outputs JSON for the frontend dashboard.
"""

import argparse
import json
import logging
import math
import os
import sys
import time
from datetime import datetime, timedelta

import numpy as np
import yfinance as yf
from scipy.optimize import brentq
from scipy.stats import norm

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Scoring constants
# ---------------------------------------------------------------------------
YIELD_CAP = 3.0            # Premium yield % that maps to 1.0
DELTA_CAP = 0.50           # Delta magnitude that maps to 1.0 (unsafe)
IV_RANK_CAP = 80.0         # HV rank value that maps to 1.0
VOLUME_CAP = 500.0         # Volume count that maps to 1.0
KELLY_CAP = 0.15           # Kelly fraction that maps to 1.0


# ---------------------------------------------------------------------------
# Black-Scholes helpers
# ---------------------------------------------------------------------------

def bs_price(S, K, T, r, sigma, option_type="put"):
    """Black-Scholes option price."""
    if T <= 0 or sigma <= 0:
        if option_type == "put":
            return max(K - S, 0.0)
        return max(S - K, 0.0)
    d1 = (math.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    if option_type == "call":
        return S * norm.cdf(d1) - K * math.exp(-r * T) * norm.cdf(d2)
    return K * math.exp(-r * T) * norm.cdf(-d2) - S * norm.cdf(-d1)


def bs_delta(S, K, T, r, sigma, option_type="put"):
    """Black-Scholes delta."""
    if T <= 0 or sigma <= 0:
        if option_type == "put":
            return -1.0 if S < K else 0.0
        return 1.0 if S > K else 0.0
    d1 = (math.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    if option_type == "call":
        return norm.cdf(d1)
    return norm.cdf(d1) - 1.0


def bs_pop(S, K, T, r, sigma, option_type="put"):
    """Probability of profit for a short option position (0.0 to 1.0)."""
    if T <= 0 or sigma <= 0:
        if option_type == "put":
            return 1.0 if S > K else 0.0
        return 1.0 if S < K else 0.0
    d2 = (math.log(S / K) + (r - 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    if option_type == "put":
        return float(norm.cdf(d2))    # P(S_T > K)
    return float(norm.cdf(-d2))       # P(S_T < K)


def implied_vol(market_price, S, K, T, r, option_type="put"):
    """Compute implied volatility via Brent's method."""
    if T <= 0:
        return 0.0
    intrinsic = max(K - S, 0.0) if option_type == "put" else max(S - K, 0.0)
    if market_price <= intrinsic + 0.01:
        return 0.0
    try:
        iv = brentq(
            lambda sig: bs_price(S, K, T, r, sig, option_type) - market_price,
            0.01, 5.0, xtol=1e-6, maxiter=200,
        )
        return iv
    except (ValueError, RuntimeError):
        return 0.0


# ---------------------------------------------------------------------------
# HV Rank (historical volatility rank, not implied volatility)
# ---------------------------------------------------------------------------

def compute_hv_rank(ticker_obj, hist_1y=None):
    """
    HV Rank = (current_hv - 1yr_low_hv) / (1yr_high_hv - 1yr_low_hv) * 100
    Uses 21-day rolling historical volatility from price data.
    """
    hist = hist_1y if hist_1y is not None else ticker_obj.history(period="1y")
    if hist.empty or len(hist) < 30:
        return 0.0, 0.0
    log_returns = np.log(hist["Close"] / hist["Close"].shift(1)).dropna()
    rolling_hv = log_returns.rolling(window=21).std() * math.sqrt(252)
    rolling_hv = rolling_hv.dropna()
    if rolling_hv.empty:
        return 0.0, 0.0
    current_hv = float(rolling_hv.iloc[-1])
    hv_high = float(rolling_hv.max())
    hv_low = float(rolling_hv.min())
    if hv_high == hv_low:
        return 50.0, current_hv
    hv_rank = (current_hv - hv_low) / (hv_high - hv_low) * 100.0
    return round(hv_rank, 1), round(current_hv * 100, 1)


# ---------------------------------------------------------------------------
# Technical Levels (Support / Resistance)
# ---------------------------------------------------------------------------

def find_swing_lows(prices, window=5):
    """Find swing low points."""
    lows = []
    arr = prices.values
    for i in range(window, len(arr) - window):
        if arr[i] == min(arr[i - window: i + window + 1]):
            lows.append(float(arr[i]))
    return lows


def find_swing_highs(prices, window=5):
    """Find swing high points."""
    highs = []
    arr = prices.values
    for i in range(window, len(arr) - window):
        if arr[i] == max(arr[i - window: i + window + 1]):
            highs.append(float(arr[i]))
    return highs


def compute_technical_levels(ticker_obj, current_price, hist_1y=None):
    """Compute support and resistance levels."""
    if hist_1y is not None and not hist_1y.empty:
        # Use last ~126 trading days (~6 months) from the 1Y history
        hist = hist_1y.iloc[-126:]
    else:
        hist = ticker_obj.history(period="6mo")
    if hist.empty:
        return {"support": [], "resistance": []}

    close = hist["Close"]
    supports = []
    resistances = []

    # Swing lows/highs
    swing_lows = find_swing_lows(close)
    swing_highs = find_swing_highs(close)

    for sl in swing_lows:
        if sl < current_price:
            supports.append({"level": round(sl, 2), "type": "Swing Low"})
    for sh in swing_highs:
        if sh > current_price:
            resistances.append({"level": round(sh, 2), "type": "Swing High"})

    # Moving averages
    for period, label in [(50, "50-DMA"), (200, "200-DMA")]:
        if len(close) >= period:
            ma = float(close.rolling(period).mean().iloc[-1])
            entry = {"level": round(ma, 2), "type": label}
            if ma < current_price:
                supports.append(entry)
            else:
                resistances.append(entry)

    # Sort and deduplicate (keep top 4 each)
    supports.sort(key=lambda x: x["level"], reverse=True)
    resistances.sort(key=lambda x: x["level"])

    # Deduplicate close levels (within 0.5%)
    def dedup(levels):
        result = []
        for lvl in levels:
            if not result or abs(lvl["level"] - result[-1]["level"]) / result[-1]["level"] > 0.005:
                result.append(lvl)
        return result[:4]

    return {"support": dedup(supports), "resistance": dedup(resistances)}


# ---------------------------------------------------------------------------
# Expiry classification
# ---------------------------------------------------------------------------

def classify_expiry(expiry_date):
    """Classify expiry into 1W / 2W / 1M buckets."""
    today = datetime.today().date()
    if isinstance(expiry_date, str):
        expiry_date = datetime.strptime(expiry_date, "%Y-%m-%d").date()
    dte = (expiry_date - today).days
    if dte <= 9:
        return "1W"
    elif dte <= 18:
        return "2W"
    else:
        return "1M"


# ---------------------------------------------------------------------------
# Kelly criterion sizing
# ---------------------------------------------------------------------------

def safe_float(val, default=0.0):
    """Convert to float, replacing NaN/None with default."""
    try:
        f = float(val)
        return default if math.isnan(f) or math.isinf(f) else f
    except (TypeError, ValueError):
        return default


def kelly_fraction(win_prob, win_return, loss_return):
    """Kelly criterion for position sizing. Returns fraction [0, 0.25]."""
    if loss_return == 0:
        return 0.0
    f = (win_prob * win_return - (1 - win_prob) * abs(loss_return)) / abs(loss_return)
    return max(0.0, min(f, 0.25))


# ---------------------------------------------------------------------------
# Composite scoring
# ---------------------------------------------------------------------------

def score_option(row, hv_rank):
    """
    Composite score for option selling (0-100).
    Weights: premium_yield 30%, delta_safety 25%, hv_rank 20%, kelly 15%, volume 10%
    """
    premium_yield = min(row.get("premium_yield", 0) / YIELD_CAP, 1.0)
    delta_safety = 1.0 - min(abs(row.get("delta", 0)) / DELTA_CAP, 1.0)
    hv_score = min(hv_rank / IV_RANK_CAP, 1.0)
    kelly_score = min(row.get("kelly", 0) / KELLY_CAP, 1.0)
    vol_score = min(row.get("volume", 0) / VOLUME_CAP, 1.0)
    score = (
        premium_yield * 30
        + delta_safety * 25
        + hv_score * 20
        + kelly_score * 15
        + vol_score * 10
    )
    return round(score, 1)


# ---------------------------------------------------------------------------
# Main analysis
# ---------------------------------------------------------------------------

def analyze(symbol, cost_basis=None, risk_free_rate=0.05, delta_range=(0.15, 0.40)):
    """
    Main analysis function.
    Fetches options chain, filters by delta, computes all metrics.
    Returns a dict ready to be serialized to JSON.
    """
    ticker = yf.Ticker(symbol)
    today = datetime.today().date()

    # Current price
    info = ticker.info
    current_price = info.get("currentPrice") or info.get("regularMarketPrice") or info.get("previousClose", 0)
    if not current_price:
        hist = ticker.history(period="1d")
        if not hist.empty:
            current_price = float(hist["Close"].iloc[-1])

    if not current_price:
        raise ValueError(f"Could not fetch price for {symbol}")

    current_price = float(current_price)
    company_name = info.get("shortName", symbol)

    # Fetch 1Y history once, reuse for HV rank and technical levels (#11)
    hist_1y = ticker.history(period="1y")

    # Earnings date
    earnings_date = None
    try:
        earnings_dates = ticker.get_earnings_dates(limit=4)
        if earnings_dates is not None and not earnings_dates.empty:
            future_dates = [d.date() for d in earnings_dates.index if d.date() >= today]
            if future_dates:
                earnings_date = min(future_dates)
    except Exception:
        pass

    # HV Rank (renamed from misleading "IV Rank")
    hv_rank, atm_hv = compute_hv_rank(ticker, hist_1y)

    # Technical levels (reuses 1Y history)
    tech_levels = compute_technical_levels(ticker, current_price, hist_1y)

    # Primary support/resistance for top cards
    primary_support = tech_levels["support"][0]["level"] if tech_levels["support"] else round(current_price * 0.95, 2)
    primary_resistance = tech_levels["resistance"][0]["level"] if tech_levels["resistance"] else round(current_price * 1.05, 2)

    # Options chain
    expirations = ticker.options
    if not expirations:
        raise ValueError(f"No options available for {symbol}")

    max_dte = 45  # Only look at expirations within 45 days

    puts_by_dte = {"1W": [], "2W": [], "1M": []}
    calls_by_dte = {"1W": [], "2W": [], "1M": []}

    for exp_str in expirations:
        exp_date = datetime.strptime(exp_str, "%Y-%m-%d").date()
        dte = (exp_date - today).days
        if dte < 1 or dte > max_dte:
            continue

        bucket = classify_expiry(exp_date)
        T = dte / 365.0

        try:
            chain = ticker.option_chain(exp_str)
        except Exception as e:
            logger.warning("Failed to fetch option chain for %s exp %s: %s", symbol, exp_str, e)
            continue

        # Process puts (OTM: strike < current price)
        for _, row in chain.puts.iterrows():
            strike = safe_float(row["strike"])
            if strike <= 0 or strike >= current_price:
                continue
            bid = safe_float(row.get("bid"))
            ask = safe_float(row.get("ask"))
            mid = (bid + ask) / 2.0
            # Fall back to lastPrice when market is closed (bid/ask = 0)
            if mid <= 0.01:
                mid = safe_float(row.get("lastPrice"))
            if mid <= 0.01:
                continue

            iv_val = implied_vol(mid, current_price, strike, T, risk_free_rate, "put")
            # Fall back to yfinance IV if computed IV is zero, but only if reasonable (5%-500%)
            if iv_val <= 0:
                yf_iv = safe_float(row.get("impliedVolatility"))
                if 0.05 <= yf_iv <= 5.0:
                    iv_val = yf_iv
            delta_val = bs_delta(current_price, strike, T, risk_free_rate, iv_val if iv_val > 0 else 0.3, "put")

            if not (delta_range[0] <= abs(delta_val) <= delta_range[1]):
                continue

            premium_yield = (mid / strike) * 100.0
            annual_yield = premium_yield * (365.0 / dte)
            win_prob = 1.0 - abs(delta_val)
            k = kelly_fraction(win_prob, mid / strike, 1.0 - (strike - mid) / strike)
            pop_val = bs_pop(current_price, strike, T, risk_free_rate, iv_val if iv_val > 0 else 0.3, "put")

            entry = {
                "strike": round(strike, 2),
                "expiry": exp_str,
                "dte": dte,
                "bid": round(bid, 2),
                "ask": round(ask, 2),
                "mid": round(mid, 2),
                "volume": int(safe_float(row.get("volume"))),
                "open_interest": int(safe_float(row.get("openInterest"))),
                "iv": round(iv_val * 100, 1),
                "delta": round(delta_val, 3),
                "pop": round(pop_val * 100, 1),
                "premium_yield": round(premium_yield, 2),
                "annual_yield": round(annual_yield, 1),
                "kelly": round(k, 4),
                "crosses_earnings": earnings_date is not None and exp_date >= earnings_date,
                "score": 0,
            }
            entry["score"] = score_option(entry, hv_rank)
            puts_by_dte[bucket].append(entry)

        # Process calls
        for _, row in chain.calls.iterrows():
            strike = safe_float(row["strike"])
            if strike <= current_price or strike <= 0:
                continue
            bid = safe_float(row.get("bid"))
            ask = safe_float(row.get("ask"))
            mid = (bid + ask) / 2.0
            # Fall back to lastPrice when market is closed (bid/ask = 0)
            if mid <= 0.01:
                mid = safe_float(row.get("lastPrice"))
            if mid <= 0.01:
                continue

            iv_val = implied_vol(mid, current_price, strike, T, risk_free_rate, "call")
            # Fall back to yfinance IV if computed IV is zero, but only if reasonable (5%-500%)
            if iv_val <= 0:
                yf_iv = safe_float(row.get("impliedVolatility"))
                if 0.05 <= yf_iv <= 5.0:
                    iv_val = yf_iv
            delta_val = bs_delta(current_price, strike, T, risk_free_rate, iv_val if iv_val > 0 else 0.3, "call")

            if not (delta_range[0] <= abs(delta_val) <= delta_range[1]):
                continue

            premium_yield = (mid / strike) * 100.0
            annual_yield = premium_yield * (365.0 / dte)
            win_prob = 1.0 - abs(delta_val)
            k = kelly_fraction(win_prob, mid / strike, (strike - mid) / strike)
            pop_val = bs_pop(current_price, strike, T, risk_free_rate, iv_val if iv_val > 0 else 0.3, "call")

            entry = {
                "strike": round(strike, 2),
                "expiry": exp_str,
                "dte": dte,
                "bid": round(bid, 2),
                "ask": round(ask, 2),
                "mid": round(mid, 2),
                "volume": int(safe_float(row.get("volume"))),
                "open_interest": int(safe_float(row.get("openInterest"))),
                "iv": round(iv_val * 100, 1),
                "delta": round(delta_val, 3),
                "pop": round(pop_val * 100, 1),
                "premium_yield": round(premium_yield, 2),
                "annual_yield": round(annual_yield, 1),
                "kelly": round(k, 4),
                "crosses_earnings": earnings_date is not None and exp_date >= earnings_date,
                "score": 0,
            }
            entry["score"] = score_option(entry, hv_rank)
            calls_by_dte[bucket].append(entry)

    # Sort each bucket by score descending
    for bucket in puts_by_dte:
        puts_by_dte[bucket].sort(key=lambda x: x["score"], reverse=True)
    for bucket in calls_by_dte:
        calls_by_dte[bucket].sort(key=lambda x: x["score"], reverse=True)

    # Build result
    result = {
        "symbol": symbol.upper(),
        "company_name": company_name,
        "current_price": round(current_price, 2),
        "generated_at": datetime.now().isoformat(),
        "iv_rank": hv_rank,
        "atm_iv": atm_hv,
        "primary_support": primary_support,
        "primary_resistance": primary_resistance,
        "technical_levels": tech_levels,
        "earnings_date": earnings_date.isoformat() if earnings_date else None,
        "puts": puts_by_dte,
        "calls": calls_by_dte,
    }

    # Wheel summary (only when cost_basis is provided)
    if cost_basis is not None:
        unrealized_pnl = current_price - cost_basis
        unrealized_pct = (unrealized_pnl / cost_basis) * 100.0

        # Estimate premium collected (sum of top call mids across buckets)
        estimated_premium = 0.0
        for bucket in calls_by_dte:
            if calls_by_dte[bucket]:
                estimated_premium += calls_by_dte[bucket][0]["mid"]

        result["wheel_summary"] = {
            "cost_basis": round(cost_basis, 2),
            "current_price": round(current_price, 2),
            "unrealized_pnl": round(unrealized_pnl, 2),
            "unrealized_pct": round(unrealized_pct, 2),
            "breakeven": round(cost_basis, 2),
            "next_call_premium": round(calls_by_dte["1W"][0]["mid"], 2) if calls_by_dte["1W"] else 0.0,
            "effective_basis": round(cost_basis - estimated_premium, 2),
        }

    return result


# ---------------------------------------------------------------------------
# Response cache
# ---------------------------------------------------------------------------

CACHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".cache")
CACHE_TTL = 300  # 5 minutes


def _cache_key(symbol, **kwargs):
    """Build a cache filename that includes parameter variations."""
    parts = [symbol.upper()]
    if kwargs.get("cost_basis") is not None:
        parts.append(f"cb{kwargs['cost_basis']}")
    dr = kwargs.get("delta_range")
    if dr and dr != (0.15, 0.40):
        parts.append(f"d{dr[0]}-{dr[1]}")
    return "_".join(parts) + ".json"


def get_cached_or_analyze(symbol, use_cache=True, **kwargs):
    """Return cached result if fresh, otherwise run full analysis and cache."""
    os.makedirs(CACHE_DIR, exist_ok=True)
    cache_file = os.path.join(CACHE_DIR, _cache_key(symbol, **kwargs))
    if use_cache and os.path.exists(cache_file):
        age = time.time() - os.path.getmtime(cache_file)
        if age < CACHE_TTL:
            with open(cache_file) as f:
                return json.load(f)
    result = analyze(symbol, **kwargs)
    with open(cache_file, "w") as f:
        json.dump(result, f)
    return result


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Wheel Strategy Analyzer")
    parser.add_argument("symbol", help="Ticker symbol (e.g., AAPL)")
    parser.add_argument("--cost-basis", type=float, default=None,
                        help="Cost basis per share (enables wheel summary)")
    parser.add_argument("--output", "-o", type=str, default=None,
                        help="Output JSON file path")
    parser.add_argument("--delta-min", type=float, default=0.15,
                        help="Minimum absolute delta filter (default: 0.15)")
    parser.add_argument("--delta-max", type=float, default=0.40,
                        help="Maximum absolute delta filter (default: 0.40)")
    parser.add_argument("--no-cache", action="store_true",
                        help="Bypass response cache")
    args = parser.parse_args()

    print(f"Analyzing {args.symbol.upper()}...")
    try:
        result = get_cached_or_analyze(
            args.symbol,
            use_cache=not args.no_cache,
            cost_basis=args.cost_basis,
            delta_range=(args.delta_min, args.delta_max),
        )
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)

    json_str = json.dumps(result, indent=2)

    if args.output:
        with open(args.output, "w") as f:
            f.write(json_str)
        print(f"Output written to {args.output}")
    else:
        print(json_str)

    # Print summary
    total_puts = sum(len(v) for v in result["puts"].values())
    total_calls = sum(len(v) for v in result["calls"].values())
    print(f"\n{result['symbol']} @ ${result['current_price']:.2f}")
    print(f"HV Rank: {result['iv_rank']:.1f}  |  ATM HV: {result['atm_iv']:.1f}%")
    print(f"Puts found: {total_puts}  |  Calls found: {total_calls}")
    if "wheel_summary" in result:
        ws = result["wheel_summary"]
        print(f"Wheel: Cost Basis ${ws['cost_basis']:.2f} → P&L {ws['unrealized_pct']:+.2f}%")


if __name__ == "__main__":
    main()
