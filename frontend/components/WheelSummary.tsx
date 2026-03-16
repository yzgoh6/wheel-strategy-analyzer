"use client";

import { WheelSummary as WheelSummaryType } from "@/types/analyzer";

interface WheelSummaryProps {
  summary: WheelSummaryType;
  units: number;
}

export default function WheelSummary({ summary, units }: WheelSummaryProps) {
  const pnlPositive = summary.unrealized_pnl >= 0;
  const pnlColor = pnlPositive ? "text-accent-put" : "text-red-400";
  const totalPnl = units > 0 ? summary.unrealized_pnl * units : 0;
  const totalCost = units > 0 ? summary.cost_basis * units : 0;
  const totalValue = units > 0 ? summary.current_price * units : 0;
  const barWidth = Math.min(
    Math.abs(summary.unrealized_pct) / 20 * 100,
    100
  );
  const barColor = pnlPositive ? "#1D9E75" : "#EF4444";

  return (
    <div className="bg-surface-card border-0.5 border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wider">
          Wheel Summary
        </h3>
        <span className="text-xs text-text-muted">Covered Call Mode</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div>
          <div className="text-xs text-text-muted mb-0.5">Cost Basis</div>
          <div className="font-mono text-lg font-semibold">${summary.cost_basis.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5">Current Price</div>
          <div className="font-mono text-lg font-semibold">${summary.current_price.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5">P&L / Share</div>
          <div className={`font-mono text-lg font-semibold ${pnlColor}`}>
            {pnlPositive ? "+" : ""}${summary.unrealized_pnl.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5">Effective Basis</div>
          <div className="font-mono text-lg font-semibold">${summary.effective_basis.toFixed(2)}</div>
        </div>
      </div>
      {units > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 pt-3 border-t-0.5 border-border">
          <div>
            <div className="text-xs text-text-muted mb-0.5">Units</div>
            <div className="font-mono text-lg font-semibold">{units}</div>
          </div>
          <div>
            <div className="text-xs text-text-muted mb-0.5">Total Cost</div>
            <div className="font-mono text-lg font-semibold">${totalCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </div>
          <div>
            <div className="text-xs text-text-muted mb-0.5">Market Value</div>
            <div className="font-mono text-lg font-semibold">${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </div>
          <div>
            <div className="text-xs text-text-muted mb-0.5">Total P&L</div>
            <div className={`font-mono text-lg font-bold ${pnlColor}`}>
              {totalPnl >= 0 ? "+" : ""}${totalPnl.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      )}
      {/* P&L bar */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-text-muted w-20">P&L</span>
        <div className="flex-1 h-2 bg-surface rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${barWidth}%`, backgroundColor: barColor }}
          />
        </div>
        <span className={`font-mono text-xs ${pnlColor} w-16 text-right`}>
          {pnlPositive ? "+" : ""}{summary.unrealized_pct.toFixed(2)}%
        </span>
      </div>
    </div>
  );
}
