"use client";

import { TechnicalLevels as TechnicalLevelsType } from "@/types/analyzer";

interface TechnicalLevelsProps {
  levels: TechnicalLevelsType;
  currentPrice: number;
}

export default function TechnicalLevels({ levels, currentPrice }: TechnicalLevelsProps) {
  return (
    <div className="bg-surface-card border-0.5 border-border rounded-lg p-5">
      <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wider mb-4">
        Technical Levels
      </h3>
      <div className="grid grid-cols-2 gap-6">
        {/* Support */}
        <div>
          <div className="text-xs text-accent-put font-medium uppercase tracking-wider mb-2">
            Support
          </div>
          {levels.support.length ? (
            <div className="space-y-2">
              {levels.support.map((s, i) => {
                const dist = ((currentPrice - s.level) / currentPrice * 100).toFixed(1);
                return (
                  <div key={i} className="flex justify-between items-center">
                    <div>
                      <span className="font-mono text-sm">${s.level.toFixed(2)}</span>
                      <span className="text-xs text-text-muted ml-2">({dist}%)</span>
                    </div>
                    <span className="text-xs text-text-muted">{s.type}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-text-muted">No levels found</div>
          )}
        </div>
        {/* Resistance */}
        <div>
          <div className="text-xs text-accent-call font-medium uppercase tracking-wider mb-2">
            Resistance
          </div>
          {levels.resistance.length ? (
            <div className="space-y-2">
              {levels.resistance.map((r, i) => {
                const dist = ((r.level - currentPrice) / currentPrice * 100).toFixed(1);
                return (
                  <div key={i} className="flex justify-between items-center">
                    <div>
                      <span className="font-mono text-sm">${r.level.toFixed(2)}</span>
                      <span className="text-xs text-text-muted ml-2">({dist}%)</span>
                    </div>
                    <span className="text-xs text-text-muted">{r.type}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-text-muted">No levels found</div>
          )}
        </div>
      </div>
    </div>
  );
}
