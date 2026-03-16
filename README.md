# Wheel Strategy Analyzer

A full-stack tool for analyzing options chains for the wheel strategy: **Sell Puts → Get Assigned → Sell Covered Calls → Repeat**.

## Architecture

```
wheel-analyzer/
├── backend/
│   ├── wheel_analyzer.py     # Core analysis engine
│   └── requirements.txt
└── frontend/
    ├── app/
    │   ├── api/analyze/route.ts  # API route (calls Python backend)
    │   ├── page.tsx              # Main dashboard
    │   ├── layout.tsx
    │   └── globals.css
    ├── components/
    │   ├── OptionTable.tsx       # Memoized options table
    │   ├── TopCards.tsx          # HV Rank, ATM HV, Support, Resistance
    │   ├── LegSwitcher.tsx      # PUT / CALL toggle
    │   ├── DteTabs.tsx          # 1W / 2W / 1M expiry tabs
    │   ├── RecommendedCard.tsx  # Top-scored option highlight
    │   ├── WheelSummary.tsx     # P&L and effective basis bar
    │   └── TechnicalLevels.tsx  # Support / resistance levels
    ├── data/
    │   └── demo.ts              # Demo AAPL data for offline use
    └── types/
        └── analyzer.ts          # TypeScript interfaces
```

- **Backend**: Python — yfinance, Black-Scholes pricing (scipy), composite scoring
- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS dark-theme dashboard

## Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt

# Basic analysis
python3 wheel_analyzer.py AAPL --output ../frontend/public/data.json

# With cost basis (enables wheel summary)
python3 wheel_analyzer.py AAPL --cost-basis 185.00 --output ../frontend/public/data.json

# Custom delta range
python3 wheel_analyzer.py AAPL --delta-min 0.20 --delta-max 0.35
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:3000
```

The dashboard can also be used standalone — enter a ticker and click **Analyze** to fetch live data via the `/api/analyze` route, or **Upload** a previously generated JSON file.

## Features

- **Black-Scholes pricing** with implied volatility via Brent's method
- **HV Rank** — 1-year historical volatility percentile (21-day rolling HV)
- **Technical levels** — support/resistance from swing lows/highs + 50/200-DMA
- **Kelly criterion** position sizing for both puts and calls
- **Composite scoring** (premium yield, delta safety, HV rank, Kelly, volume)
- **PUT / CALL leg toggle** with 1W / 2W / 1M expiry tabs
- **Wheel Summary** bar when holding assigned shares (cost basis + units tracking)
- **File upload** with size limit (5 MB) and JSON shape validation
- **Demo mode** with realistic AAPL data when no backend data available

## Scoring Weights

| Factor | Weight | Max Reference |
|---|---|---|
| Premium Yield | 30% | 3.0% yield |
| Delta Safety | 25% | \|delta\| < 0.50 |
| HV Rank | 20% | 80+ rank |
| Kelly Fraction | 15% | 0.15 fraction |
| Volume | 10% | 500 contracts |

## API

### `GET /api/analyze`

| Param | Type | Description |
|---|---|---|
| `symbol` | string | Ticker symbol (1–5 letters, required) |
| `cost_basis` | number | Per-share cost basis (optional, enables wheel summary) |

Returns `AnalyzerData` JSON (see `frontend/types/analyzer.ts` for the full schema).

## CLI

```
usage: wheel_analyzer.py [-h] [--cost-basis COST_BASIS] [--output OUTPUT]
                         [--delta-min DELTA_MIN] [--delta-max DELTA_MAX]
                         symbol

Wheel Strategy Analyzer

positional arguments:
  symbol                Ticker symbol (e.g., AAPL)

options:
  --cost-basis COST_BASIS   Cost basis per share (enables wheel summary)
  --output, -o OUTPUT       Output JSON file path
  --delta-min DELTA_MIN     Minimum absolute delta filter (default: 0.15)
  --delta-max DELTA_MAX     Maximum absolute delta filter (default: 0.40)
```
