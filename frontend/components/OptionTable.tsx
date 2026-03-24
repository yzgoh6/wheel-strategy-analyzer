"use client";

import { memo } from "react";
import { OptionEntry, Leg } from "@/types/analyzer";
import InfoTip from "@/components/InfoTip";

interface OptionTableProps {
  options: OptionEntry[];
  leg: Leg;
}

const OptionRow = memo(function OptionRow({
  opt,
  isFirst,
}: {
  opt: OptionEntry;
  isFirst: boolean;
}) {
  return (
    <tr
      className={`border-b-0.5 border-border hover:bg-surface-hover transition-colors ${
        isFirst ? "bg-surface-hover/50" : ""
      }`}
    >
      <td className="px-4 py-2.5 font-mono font-medium">${opt.strike.toFixed(2)}</td>
      <td className="px-4 py-2.5 text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          {opt.expiry}
          {opt.crosses_earnings && (
            <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold bg-yellow-500/20 text-yellow-400" title="Expiry crosses earnings date">
              E
            </span>
          )}
        </span>
      </td>
      <td className="px-4 py-2.5 font-mono text-right">{opt.bid.toFixed(2)}</td>
      <td className="px-4 py-2.5 font-mono text-right">{opt.ask.toFixed(2)}</td>
      <td className="px-4 py-2.5 font-mono text-right font-medium">{opt.mid.toFixed(2)}</td>
      <td className="px-4 py-2.5 font-mono text-right">{opt.iv.toFixed(1)}%</td>
      <td className="px-4 py-2.5 font-mono text-right">{opt.delta.toFixed(3)}</td>
      <td className={`px-4 py-2.5 font-mono text-right ${(opt.pop ?? 0) >= 70 ? "text-accent-put" : ""}`}>
        {(opt.pop ?? 0).toFixed(1)}%
      </td>
      <td className="px-4 py-2.5 font-mono text-right">{opt.premium_yield.toFixed(2)}%</td>
      <td className="px-4 py-2.5 font-mono text-right">{opt.annual_yield.toFixed(1)}%</td>
      <td className="px-4 py-2.5 font-mono text-right text-text-secondary">{opt.volume}</td>
      <td className="px-4 py-2.5 font-mono text-right text-text-secondary">{opt.open_interest}</td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="score-bar flex-1">
            <div
              className="score-bar-fill"
              style={{
                width: `${Math.min(opt.score, 100)}%`,
              }}
            />
          </div>
          <span className="font-mono text-xs text-text-secondary w-8 text-right">
            {opt.score.toFixed(0)}
          </span>
        </div>
      </td>
    </tr>
  );
});

export default function OptionTable({ options, leg }: OptionTableProps) {
  if (!options.length) {
    return (
      <div className="bg-surface-card border-0.5 border-border rounded-lg p-8 text-center text-text-muted">
        No options match the filter criteria
      </div>
    );
  }

  const accentColor = leg === "PUT" ? "#1D9E75" : "#BA7517";

  return (
    <div className="bg-surface-card border-0.5 border-border rounded-lg overflow-hidden">
      <style>{`.score-bar-fill { background-color: ${accentColor}; }`}</style>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-0.5 border-border">
              <th className="text-left px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Strike</th>
              <th className="text-left px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Expiry</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Bid</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Ask</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Mid</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">IV</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Delta</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">
                <span className="inline-flex items-center gap-1 justify-end">
                  PoP
                  <InfoTip size="md" text="Probability of Profit — chance the option expires worthless and you keep the full premium. Calculated via Black-Scholes N(d2). Higher = safer but lower premium." />
                </span>
              </th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Yield</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Annual</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">Vol</th>
              <th className="text-right px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider">OI</th>
              <th className="px-4 py-3 text-xs text-text-muted font-medium uppercase tracking-wider w-28">
                <span className="inline-flex items-center gap-1">
                  Score
                  <InfoTip size="md" text="Composite score (0-100): Premium Yield 30% + Delta Safety 25% + HV Rank 20% + Kelly Criterion 15% + Volume 10%. Higher score = better risk/reward." />
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {options.map((opt, i) => (
              <OptionRow
                key={`${opt.strike}-${opt.expiry}`}
                opt={opt}
                isFirst={i === 0}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
