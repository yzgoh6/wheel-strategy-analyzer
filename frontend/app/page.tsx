"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { AnalyzerData, Leg, DteBucket } from "@/types/analyzer";
import TopCards from "@/components/TopCards";
import LegSwitcher from "@/components/LegSwitcher";
import DteTabs from "@/components/DteTabs";
import RecommendedCard from "@/components/RecommendedCard";
import OptionTable from "@/components/OptionTable";
import WheelSummary from "@/components/WheelSummary";
import TechnicalLevels from "@/components/TechnicalLevels";
import DashboardSkeleton from "@/components/Skeleton";
import YieldDeltaScatter from "@/components/ScatterChart";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const API_TIMEOUT_MS = 60_000;
const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours
const WATCHLIST_KEY = "wheel-watchlist-symbols";

function isAnalyzerData(obj: unknown): obj is AnalyzerData {
  if (typeof obj !== "object" || obj === null) return false;
  const d = obj as Record<string, unknown>;
  return (
    typeof d.symbol === "string" &&
    typeof d.current_price === "number" &&
    typeof d.puts === "object" &&
    typeof d.calls === "object"
  );
}

export default function Home() {
  const [data, setData] = useState<AnalyzerData | null>(null);
  const [leg, setLeg] = useState<Leg>("PUT");
  const [dte, setDte] = useState<DteBucket>("2W");
  const [loading, setLoading] = useState(false);
  const [ticker, setTicker] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [units, setUnits] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Watchlist state
  const [watchlist, setWatchlist] = useState<Map<string, AnalyzerData>>(new Map());
  const [watchlistLoading, setWatchlistLoading] = useState<Set<string>>(new Set());

  // Staleness check
  const isStale =
    data !== null &&
    Date.now() - new Date(data.generated_at).getTime() > STALE_THRESHOLD_MS;

  // Restore watchlist from localStorage on mount — fetch fresh data for each
  useEffect(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_KEY);
      if (saved) {
        const symbols: string[] = JSON.parse(saved);
        if (Array.isArray(symbols) && symbols.length > 0) {
          symbols.forEach((sym) => {
            handleWatchlistRefresh(sym);
          });
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist watchlist symbols to localStorage
  useEffect(() => {
    const symbols = Array.from(watchlist.keys());
    if (symbols.length > 0) {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(symbols));
    } else {
      localStorage.removeItem(WATCHLIST_KEY);
    }
  }, [watchlist]);

  // Try to load data.json on mount — only use it if it has actual option data
  useEffect(() => {
    const controller = new AbortController();
    fetch("/data.json", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("No data.json");
        return res.json();
      })
      .then((json: unknown) => {
        if (!isAnalyzerData(json)) return;
        const d = json as AnalyzerData;
        const hasOptions = Object.values(d.puts).some((b) => b.length > 0)
          || Object.values(d.calls).some((b) => b.length > 0);
        if (hasOptions) {
          setData(d);
          setWatchlist((prev) => new Map(prev).set(d.symbol, d));
        }
      })
      .catch(() => {
        // No data.json available — stay on empty state
      });
    return () => controller.abort();
  }, []);

  const analyzeSymbol = useCallback(async (sym: string, cb?: string) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const params = new URLSearchParams({ symbol: sym });
      if (cb) params.set("cost_basis", cb);
      const res = await fetch(`/api/analyze?${params}`, { signal: controller.signal });
      const json: unknown = await res.json();
      if (!res.ok) {
        const errObj = json as { error?: string };
        throw new Error(errObj?.error || "Analysis failed");
      }
      if (!isAnalyzerData(json)) throw new Error("Invalid response shape from API");
      return json as AnalyzerData;
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  const handleAnalyze = async () => {
    if (!ticker.trim()) return;
    const sym = ticker.trim().toUpperCase();
    const cb = costBasis.trim();
    if (cb && (isNaN(Number(cb)) || Number(cb) <= 0)) {
      setError("Cost basis must be a positive number");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await analyzeSymbol(sym, cb || undefined);
      const hasOptions = Object.values(result.puts).some((b) => b.length > 0)
        || Object.values(result.calls).some((b) => b.length > 0);
      if (!hasOptions) {
        setError(`No options found for ${result.symbol} within the delta filter range`);
        return;
      }
      setData(result);
      setWatchlist((prev) => new Map(prev).set(result.symbol, result));
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setError("Request timed out");
      } else {
        setError(e instanceof Error ? e.message : "Analysis failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleWatchlistClick = (sym: string) => {
    const entry = watchlist.get(sym);
    if (entry) {
      setData(entry);
      setTicker(sym);
    }
  };

  const handleWatchlistRefresh = async (sym: string) => {
    setWatchlistLoading((prev) => new Set(prev).add(sym));
    try {
      const result = await analyzeSymbol(sym);
      setWatchlist((prev) => new Map(prev).set(sym, result));
      if (data?.symbol === sym) setData(result);
    } catch {
      // Silently fail for background refreshes
    } finally {
      setWatchlistLoading((prev) => {
        const next = new Set(prev);
        next.delete(sym);
        return next;
      });
    }
  };

  const handleWatchlistRemove = (sym: string) => {
    setWatchlist((prev) => {
      const next = new Map(prev);
      next.delete(sym);
      return next;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".json")) {
      setError("Only .json files are accepted");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("File too large (max 5 MB)");
      return;
    }
    setLoading(true);
    setError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed: unknown = JSON.parse(ev.target?.result as string);
        if (!isAnalyzerData(parsed)) throw new Error("Invalid data shape");
        setData(parsed);
        setWatchlist((prev) => new Map(prev).set(parsed.symbol, parsed));
      } catch {
        setError("Invalid or malformed JSON file");
      } finally {
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const options = data ? (leg === "PUT" ? data.puts[dte] || [] : data.calls[dte] || []) : [];
  const topPick = options.length ? options[0] : null;
  const accentBg = leg === "PUT" ? "bg-accent-put" : "bg-accent-call";

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          {data ? (
            <>
              <h1 className="text-2xl font-bold tracking-tight">
                {data.symbol}{" "}
                <span className="text-text-secondary font-normal text-lg">
                  {data.company_name}
                </span>
              </h1>
              <div className="text-sm text-text-muted mt-0.5">
                <span className="font-mono text-text-primary text-lg font-semibold">
                  ${data.current_price.toFixed(2)}
                </span>
                <span className="ml-3">
                  Updated {new Date(data.generated_at).toLocaleString()}
                </span>
                {data.earnings_date && (
                  <span className="ml-3 text-yellow-400">
                    Earnings {data.earnings_date}
                  </span>
                )}
              </div>
            </>
          ) : (
            <h1 className="text-2xl font-bold tracking-tight">
              Wheel Strategy Analyzer
            </h1>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Ticker"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
            className="w-24 px-3 py-2 text-sm font-mono bg-surface-card border-0.5 border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-put"
          />
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Cost Basis"
            value={costBasis}
            onChange={(e) => setCostBasis(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
            className="w-28 px-3 py-2 text-sm font-mono bg-surface-card border-0.5 border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-put"
          />
          <input
            type="number"
            min="1"
            step="1"
            placeholder="Units"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
            className="w-20 px-3 py-2 text-sm font-mono bg-surface-card border-0.5 border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-put"
          />
          <button
            onClick={handleAnalyze}
            disabled={loading || !ticker.trim()}
            className="px-4 py-2 text-sm bg-accent-put text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 text-sm bg-surface-card border-0.5 border-border rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
          >
            Upload
          </button>
        </div>
      </div>

      {/* Watchlist bar */}
      {watchlist.size > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {Array.from(watchlist.entries()).map(([sym, entry]) => {
            const isActive = sym === data?.symbol;
            const isRefreshing = watchlistLoading.has(sym);
            const topScore = Math.max(
              ...Object.values(entry.puts).flatMap((b) => b.map((o) => o.score)),
              ...Object.values(entry.calls).flatMap((b) => b.map((o) => o.score)),
              0,
            );
            return (
              <div
                key={sym}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-mono cursor-pointer transition-colors border-0.5 ${
                  isActive
                    ? "bg-accent-put-dim border-accent-put text-accent-put"
                    : "bg-surface-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                }`}
              >
                <span onClick={() => handleWatchlistClick(sym)}>{sym}</span>
                <span className="text-xs text-text-muted">{topScore.toFixed(0)}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); handleWatchlistRefresh(sym); }}
                  className="text-text-muted hover:text-text-primary text-sm ml-1 leading-none"
                  title="Refresh"
                >
                  {isRefreshing ? "..." : "\u21BB"}
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleWatchlistRemove(sym); }}
                  className="text-text-muted hover:text-red-400 text-sm leading-none"
                  title="Remove"
                >
                  {"\u00d7"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="bg-red-500/10 border-0.5 border-red-500/30 rounded-lg px-4 py-2 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Staleness warning */}
      {isStale && data && (
        <div className="bg-yellow-500/10 border-0.5 border-yellow-500/30 rounded-lg px-4 py-2 text-sm text-yellow-400 flex items-center justify-between">
          <span>Data is more than 24 hours old (generated {new Date(data.generated_at).toLocaleString()})</span>
          <button
            onClick={async () => {
              setTicker(data.symbol);
              setLoading(true);
              setError("");
              try {
                const result = await analyzeSymbol(data.symbol);
                setData(result);
                setWatchlist((prev) => new Map(prev).set(result.symbol, result));
              } catch (e: unknown) {
                setError(e instanceof Error ? e.message : "Analysis failed");
              } finally {
                setLoading(false);
              }
            }}
            className="px-3 py-1 text-xs bg-yellow-500/20 rounded hover:bg-yellow-500/30 transition-colors"
          >
            Re-analyze
          </button>
        </div>
      )}

      {/* Loading skeleton or content */}
      {loading ? (
        <DashboardSkeleton />
      ) : !data ? (
        <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
          <div className="text-5xl font-bold text-text-muted opacity-30">&#x2699;</div>
          <div className="text-text-secondary text-lg">Enter a ticker to get started</div>
          <div className="text-text-muted text-sm">
            Type a symbol above and click Analyze, or upload a JSON file
          </div>
        </div>
      ) : (
        <>
          {/* Top metric cards */}
          <TopCards
            ivRank={data.iv_rank}
            atmIv={data.atm_iv}
            support={data.primary_support}
            resistance={data.primary_resistance}
          />

          {/* Wheel Summary (only if cost_basis present) */}
          {data.wheel_summary && <WheelSummary summary={data.wheel_summary} units={Number(units) || 0} />}

          {/* Controls */}
          <div className="flex items-center justify-between">
            <LegSwitcher active={leg} onChange={setLeg} />
            <DteTabs active={dte} onChange={setDte} accent={accentBg} />
          </div>

          {/* Recommended card */}
          <RecommendedCard option={topPick} leg={leg} currentPrice={data.current_price} />

          {/* Options table */}
          <OptionTable options={options} leg={leg} />

          {/* Scatter plot */}
          <YieldDeltaScatter options={options} leg={leg} />

          {/* Technical levels */}
          <TechnicalLevels levels={data.technical_levels} currentPrice={data.current_price} />
        </>
      )}

      {/* Footer */}
      <div className="text-center text-xs text-text-muted py-4">
        Wheel Strategy Analyzer · Data is for informational purposes only
      </div>
    </main>
  );
}
