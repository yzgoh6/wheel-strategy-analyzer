"use client";

import { useMemo } from "react";
import {
  ScatterChart as RechartsScatter,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { OptionEntry, Leg } from "@/types/analyzer";

interface ScatterChartProps {
  options: OptionEntry[];
  leg: Leg;
}

interface ChartPoint {
  x: number;
  y: number;
  score: number;
  strike: number;
  pop: number;
}

function interpolateColor(score: number, base: [number, number, number]): string {
  const t = Math.min(score / 100, 1);
  const r = Math.round(base[0] * (0.3 + 0.7 * t));
  const g = Math.round(base[1] * (0.3 + 0.7 * t));
  const b = Math.round(base[2] * (0.3 + 0.7 * t));
  return `rgb(${r},${g},${b})`;
}

function CustomDot(props: { cx: number; cy: number; payload: ChartPoint; leg: Leg }) {
  const { cx, cy, payload, leg } = props;
  const base: [number, number, number] = leg === "PUT" ? [29, 158, 117] : [186, 117, 23];
  const fill = interpolateColor(payload.score, base);
  return <circle cx={cx} cy={cy} r={5} fill={fill} stroke="none" opacity={0.85} />;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: ChartPoint }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-surface-card border-0.5 border-border rounded-lg px-3 py-2 text-xs space-y-0.5">
      <div className="font-mono font-medium">${d.strike.toFixed(2)}</div>
      <div className="text-text-secondary">Delta: {d.x.toFixed(3)}</div>
      <div className="text-text-secondary">Yield: {d.y.toFixed(2)}%</div>
      <div className="text-text-secondary">PoP: {d.pop.toFixed(1)}%</div>
      <div className="text-text-secondary">Score: {d.score.toFixed(0)}</div>
    </div>
  );
}

export default function YieldDeltaScatter({ options, leg }: ScatterChartProps) {
  const points = useMemo<ChartPoint[]>(
    () =>
      options.map((o) => ({
        x: Math.abs(o.delta),
        y: o.premium_yield,
        score: o.score,
        strike: o.strike,
        pop: o.pop ?? 0,
      })),
    [options],
  );

  if (points.length < 2) return null;

  return (
    <div className="bg-surface-card border-0.5 border-border rounded-lg p-5">
      <h3 className="text-xs text-text-muted font-medium uppercase tracking-wider mb-4">
        Risk / Reward
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <RechartsScatter data={points}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
          <XAxis
            dataKey="x"
            type="number"
            name="|Delta|"
            tick={{ fill: "#6B7280", fontSize: 11 }}
            tickFormatter={(v: number) => v.toFixed(2)}
            label={{ value: "|Delta|", position: "insideBottom", offset: -5, fill: "#6B7280", fontSize: 11 }}
          />
          <YAxis
            dataKey="y"
            type="number"
            name="Yield %"
            tick={{ fill: "#6B7280", fontSize: 11 }}
            tickFormatter={(v: number) => `${v.toFixed(1)}%`}
            label={{ value: "Yield %", angle: -90, position: "insideLeft", fill: "#6B7280", fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Scatter
            data={points}
            shape={(props) => {
              const p = props as unknown as { cx: number; cy: number; payload: ChartPoint };
              return <CustomDot cx={p.cx} cy={p.cy} payload={p.payload} leg={leg} />;
            }}
          />
        </RechartsScatter>
      </ResponsiveContainer>
    </div>
  );
}
