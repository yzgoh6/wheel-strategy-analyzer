"use client";

import { useState, useEffect, useRef } from "react";
import { AnalyzerData, Leg, DteBucket } from "@/types/analyzer";
import TopCards from "@/components/TopCards";
import LegSwitcher from "@/components/LegSwitcher";
import DteTabs from "@/components/DteTabs";
import RecommendedCard from "@/components/RecommendedCard";
import OptionTable from "@/components/OptionTable";
import WheelSummary from "@/components/WheelSummary";
import TechnicalLevels from "@/components/TechnicalLevels";
import DEMO_DATA from "@/data/demo";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const API_TIMEOUT_MS = 60_000;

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
  const [data, setData] = useState<AnalyzerData>(DEMO_DATA);
  const [leg, setLeg] = useState<Leg>("PUT");
  const [dte, setDte] = useState<DteBucket>("2W");
  const [loading, setLoading] = useState(false);
  const [ticker, setTicker] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [units, setUnits] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        if (hasOptions) setData(d);
      })
      .catch(() => {
        // Fall back to demo data (already set)
      });
    return () => controller.abort();
  }, []);

  const handleAnalyze = async () => {
    if (!ticker.trim()) return;
    const cb = costBasis.trim();
    if (cb && (isNaN(Number(cb)) || Number(cb) <= 0)) {
      setError("Cost basis must be a positive number");
      return;
    }
    setLoading(true);
    setError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const params = new URLSearchParams({ symbol: ticker.trim().toUpperCase() });
      if (cb) params.set("cost_basis", cb);
      const res = await fetch(`/api/analyze?${params}`, { signal: controller.signal });
      const json: unknown = await res.json();
      if (!res.ok) {
        const errObj = json as { error?: string };
        throw new Error(errObj?.error || "Analysis failed");
      }
      if (!isAnalyzerData(json)) throw new Error("Invalid response shape from API");
      const result = json as AnalyzerData;
      const hasOptions = Object.values(result.puts).some((b) => b.length > 0)
        || Object.values(result.calls).some((b) => b.length > 0);
      if (!hasOptions) {
        setError(`No options found for ${result.symbol} within the delta filter range`);
        return;
      }
      setData(result);
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setError("Request timed out");
      } else {
        setError(e instanceof Error ? e.message : "Analysis failed");
      }
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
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
      } catch {
        setError("Invalid or malformed JSON file");
      } finally {
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const options = leg === "PUT" ? data.puts[dte] || [] : data.calls[dte] || [];
  const topPick = options.length ? options[0] : null;
  const accentBg = leg === "PUT" ? "bg-accent-put" : "bg-accent-call";

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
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
          </div>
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

      {/* Error message */}
      {error && (
        <div className="bg-red-500/10 border-0.5 border-red-500/30 rounded-lg px-4 py-2 text-sm text-red-400">
          {error}
        </div>
      )}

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

      {/* Technical levels */}
      <TechnicalLevels levels={data.technical_levels} currentPrice={data.current_price} />

      {/* Footer */}
      <div className="text-center text-xs text-text-muted py-4">
        Wheel Strategy Analyzer · Data is for informational purposes only
      </div>
    </main>
  );
}
