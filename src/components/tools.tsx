"use client";

import React, { useEffect, useState } from "react";

// Date-seeded simulations (e.g. SERP Sensor) differ between the build-time
// server render and the client render on a later day, which would trigger a
// hydration mismatch. Gate such content until after mount so the server and the
// client's first paint agree (both render the fallback), then hydrate the data.
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

// ---- Simulated-data badge ---------------------------------------------------

export function SimBadge({ live = false }: { live?: boolean }) {
  return live ? (
    <span className="badge bg-green-100 text-green-700" title="Uses live data from a real crawl">
      ● Live data
    </span>
  ) : (
    <span
      className="badge bg-amber-100 text-amber-700"
      title="Synthetic demo data — connect a real data provider for live figures"
    >
      ● Simulated data
    </span>
  );
}

// ---- Page header ------------------------------------------------------------

export function PageHeader({
  title,
  description,
  live,
  right,
}: {
  title: string;
  description?: string;
  live?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <SimBadge live={live} />
        </div>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {right}
    </div>
  );
}

// ---- Metric card ------------------------------------------------------------

export function MetricCard({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  delta?: number;
  hint?: string;
}) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-semibold text-slate-900">{value}</span>
        {delta !== undefined && delta !== 0 && (
          <span className={`text-xs font-medium ${delta > 0 ? "text-green-600" : "text-red-600"}`}>
            {delta > 0 ? "▲" : "▼"} {Math.abs(delta)}%
          </span>
        )}
      </div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}

export function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toLocaleString();
}

// ---- Sparkline (line) -------------------------------------------------------

export function Sparkline({
  data,
  width = 220,
  height = 56,
  color = "#2f6bff",
}: {
  data: { label: string; value: number }[];
  width?: number;
  height?: number;
  color?: string;
}) {
  if (!data.length) return null;
  const values = data.map((d) => d.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (data.length - 1 || 1);
  const points = data.map((d, i) => {
    const x = i * step;
    const y = height - ((d.value - min) / span) * (height - 8) - 4;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = `0,${height} ${points.join(" ")} ${width},${height}`;
  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="block">
      <polygon points={area} fill={color} opacity={0.08} />
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={2} />
    </svg>
  );
}

// ---- Bar chart (vertical) ---------------------------------------------------

export function BarChart({
  data,
  color = "#2f6bff",
  height = 120,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
          <div
            className="w-full rounded-t"
            style={{ height: `${(d.value / max) * (height - 18)}px`, background: color, minHeight: 2 }}
            title={`${d.label}: ${d.value.toLocaleString()}`}
          />
          <span className="text-[9px] text-slate-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ---- Difficulty / percentage bar -------------------------------------------

export function DiffBar({ value }: { value: number }) {
  const color = value >= 66 ? "#dc2626" : value >= 36 ? "#d97706" : "#16a34a";
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-1.5 w-14 rounded-full bg-slate-100">
        <span className="block h-1.5 rounded-full" style={{ width: `${value}%`, background: color }} />
      </span>
      <span className="tabular-nums">{value}</span>
    </span>
  );
}

const INTENT_STYLES: Record<string, string> = {
  informational: "bg-sky-100 text-sky-700",
  commercial: "bg-violet-100 text-violet-700",
  transactional: "bg-emerald-100 text-emerald-700",
  navigational: "bg-slate-100 text-slate-600",
};

export function IntentBadge({ intent }: { intent: string }) {
  return (
    <span className={`badge ${INTENT_STYLES[intent] ?? "bg-slate-100 text-slate-600"}`} title={`${intent} intent`}>
      {intent[0].toUpperCase()}
    </span>
  );
}

export function PositionDelta({ current, previous }: { current: number; previous: number }) {
  const diff = previous - current; // positive = improved (moved up)
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <span className="font-medium">{current}</span>
      {diff !== 0 && (
        <span className={`text-xs ${diff > 0 ? "text-green-600" : "text-red-600"}`}>
          {diff > 0 ? "▲" : "▼"}
          {Math.abs(diff)}
        </span>
      )}
    </span>
  );
}

// ---- Tool input form --------------------------------------------------------

export function ToolInput({
  placeholder,
  buttonLabel = "Analyze",
  defaultValue = "",
  onSubmit,
  helper,
}: {
  placeholder: string;
  buttonLabel?: string;
  defaultValue?: string;
  onSubmit: (value: string) => void;
  helper?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
      className="card mb-6 p-4"
    >
      <div className="flex flex-wrap gap-3">
        <input
          className="input flex-1"
          placeholder={placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="btn-primary" type="submit">
          {buttonLabel}
        </button>
      </div>
      {helper && <p className="mt-2 text-xs text-slate-400">{helper}</p>}
    </form>
  );
}

// ---- Simple table -----------------------------------------------------------

export function Table({
  columns,
  children,
}: {
  columns: (string | { label: string; align?: "right" | "left" })[];
  children: React.ReactNode;
}) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            {columns.map((c, i) => {
              const label = typeof c === "string" ? c : c.label;
              const align = typeof c === "string" ? "left" : c.align ?? "left";
              return (
                <th key={i} className={`px-4 py-3 ${align === "right" ? "text-right" : ""}`}>
                  {label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}
