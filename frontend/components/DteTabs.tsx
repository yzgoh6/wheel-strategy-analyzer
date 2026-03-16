"use client";

import { DteBucket } from "@/types/analyzer";

interface DteTabsProps {
  active: DteBucket;
  onChange: (dte: DteBucket) => void;
  accent: string;
}

const TABS: { key: DteBucket; label: string }[] = [
  { key: "1W", label: "1 Week" },
  { key: "2W", label: "2 Weeks" },
  { key: "1M", label: "1 Month" },
];

export default function DteTabs({ active, onChange, accent }: DteTabsProps) {
  return (
    <div className="flex gap-1">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
            active === tab.key
              ? `text-white ${accent}`
              : "text-text-muted hover:text-text-secondary hover:bg-surface-hover"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
