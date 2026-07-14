"use client";

import { PageHeader, MetricCard, Sparkline, useMounted } from "@/components/tools";
import { serpSensor } from "@/lib/market/sim";

function scoreColor(v: number) {
  if (v >= 8) return "#dc2626";
  if (v >= 6) return "#ea580c";
  if (v >= 4) return "#d97706";
  return "#16a34a";
}

export default function SensorPage() {
  const mounted = useMounted();
  const { categories, volatility, level } = serpSensor();

  if (!mounted)
    return (
      <div>
        <PageHeader title="Sensor" description="Tracks daily volatility in search-engine rankings across industries." />
        <p className="text-sm text-slate-400">Loading volatility data…</p>
      </div>
    );

  return (
    <div>
      <PageHeader title="Sensor" description="Tracks daily volatility in search-engine rankings across industries. Spikes often signal an algorithm update." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricCard label="Overall volatility" value={volatility.toFixed(1)} hint="0–10 scale" />
        <MetricCard label="Status" value={level} />
        <MetricCard label="Categories tracked" value={categories.length} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.category} className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{c.category}</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: scoreColor(c.score) }}>
                {c.score.toFixed(1)}
              </span>
            </div>
            <div className="mt-2">
              <Sparkline data={c.history} height={40} color={scoreColor(c.score)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
