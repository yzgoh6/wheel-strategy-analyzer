"use client";

interface TopCardsProps {
  ivRank: number;
  atmIv: number;
  support: number;
  resistance: number;
}

export default function TopCards({ ivRank, atmIv, support, resistance }: TopCardsProps) {
  const cards = [
    { label: "IV Rank", value: `${ivRank.toFixed(1)}%`, color: ivRank > 50 ? "text-accent-put" : "text-text-primary" },
    { label: "ATM IV", value: `${atmIv.toFixed(1)}%`, color: "text-text-primary" },
    { label: "Support", value: `$${support.toFixed(2)}`, color: "text-accent-put" },
    { label: "Resistance", value: `$${resistance.toFixed(2)}`, color: "text-accent-call" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-surface-card border-0.5 border-border rounded-lg p-4"
        >
          <div className="text-xs text-text-muted uppercase tracking-wider mb-1">
            {card.label}
          </div>
          <div className={`text-xl font-mono font-semibold ${card.color}`}>
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}
