"use client";

import { Leg } from "@/types/analyzer";

interface LegSwitcherProps {
  active: Leg;
  onChange: (leg: Leg) => void;
}

export default function LegSwitcher({ active, onChange }: LegSwitcherProps) {
  return (
    <div className="inline-flex rounded-lg border-0.5 border-border overflow-hidden">
      <button
        onClick={() => onChange("PUT")}
        className={`px-5 py-2 text-sm font-medium transition-colors ${
          active === "PUT"
            ? "bg-accent-put text-white"
            : "bg-surface-card text-text-secondary hover:bg-surface-hover"
        }`}
      >
        Sell Puts
      </button>
      <button
        onClick={() => onChange("CALL")}
        className={`px-5 py-2 text-sm font-medium transition-colors ${
          active === "CALL"
            ? "bg-accent-call text-white"
            : "bg-surface-card text-text-secondary hover:bg-surface-hover"
        }`}
      >
        Sell Calls
      </button>
    </div>
  );
}
