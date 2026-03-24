"use client";

import { OptionEntry, Leg } from "@/types/analyzer";
import InfoTip from "@/components/InfoTip";

interface RecommendedCardProps {
  option: OptionEntry | null;
  leg: Leg;
  currentPrice: number;
}

export default function RecommendedCard({ option, leg, currentPrice }: RecommendedCardProps) {
  if (!option) {
    return (
      <div className="bg-surface-card border-0.5 border-border rounded-lg p-5 text-center text-text-muted">
        No options found for this expiry window
      </div>
    );
  }

  const isPut = leg === "PUT";
  const accentBg = isPut ? "bg-accent-put-dim" : "bg-accent-call-dim";
  const accentBorder = isPut ? "border-accent-put" : "border-accent-call";
  const accentText = isPut ? "text-accent-put" : "text-accent-call";
  const otmPct = Math.abs((option.strike - currentPrice) / currentPrice * 100);

  return (
    <div className={`${accentBg} border-0.5 ${accentBorder} rounded-lg p-5`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold uppercase tracking-wider ${accentText}`}>
            Top Pick
          </span>
          <span className="text-xs text-text-muted inline-flex items-center gap-1">
            Score: {option.score}
            <InfoTip text="Composite score (0-100): Premium Yield 30% + Delta Safety 25% + HV Rank 20% + Kelly Criterion 15% + Volume 10%." />
          </span>
        </div>
        <span className="text-xs text-text-muted">{option.expiry} · {option.dte}d</span>
      </div>
      <div className="flex items-baseline gap-3 mb-4">
        <span className={`text-2xl font-mono font-bold ${accentText}`}>
          ${option.strike.toFixed(2)}
        </span>
        <span className="text-sm text-text-secondary">
          {otmPct.toFixed(1)}% OTM
        </span>
      </div>
      <div className="grid grid-cols-5 gap-4">
        <div>
          <div className="text-xs text-text-muted mb-0.5">Premium</div>
          <div className="font-mono text-sm">${option.mid.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5">Yield</div>
          <div className="font-mono text-sm">{option.premium_yield.toFixed(2)}%</div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5">Annual</div>
          <div className="font-mono text-sm">{option.annual_yield.toFixed(1)}%</div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5">Delta</div>
          <div className="font-mono text-sm">{option.delta.toFixed(3)}</div>
        </div>
        <div>
          <div className="text-xs text-text-muted mb-0.5 inline-flex items-center gap-1">
            PoP
            <InfoTip text="Probability of Profit — chance the option expires worthless and you keep the full premium." />
          </div>
          <div className={`font-mono text-sm ${(option.pop ?? 0) >= 70 ? "text-accent-put" : ""}`}>
            {(option.pop ?? 0).toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  );
}
