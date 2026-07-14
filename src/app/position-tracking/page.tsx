"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, Sparkline, PositionDelta, fmt } from "@/components/tools";
import { positionTracking } from "@/lib/market/sim";

const DEFAULT_KWS = "seo tools\nkeyword research\nbacklink checker\nrank tracker\nsite audit";

export default function PositionTracking() {
  const [domain, setDomain] = useState("example.com");
  const [kwText, setKwText] = useState(DEFAULT_KWS);
  const [committed, setCommitted] = useState({ domain: "example.com", kws: DEFAULT_KWS.split("\n") });

  const data = useMemo(
    () => positionTracking(committed.domain, committed.kws.map((k) => k.trim()).filter(Boolean)),
    [committed]
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setCommitted({ domain, kws: kwText.split("\n") });
  }

  const improved = data.rows.filter((r) => r.previous - r.current > 0).length;
  const declined = data.rows.filter((r) => r.previous - r.current < 0).length;

  return (
    <div>
      <PageHeader title="Position Tracking" description="Track your keyword rankings daily and watch your visibility trend over time." />

      <form onSubmit={submit} className="card mb-6 grid gap-4 p-4 sm:grid-cols-[1fr_2fr_auto]">
        <div>
          <label className="label">Domain</label>
          <input className="input" value={domain} onChange={(e) => setDomain(e.target.value)} />
        </div>
        <div>
          <label className="label">Keywords (one per line)</label>
          <textarea className="input h-24" value={kwText} onChange={(e) => setKwText(e.target.value)} />
        </div>
        <div className="flex items-end">
          <button className="btn-primary" type="submit">Track</button>
        </div>
      </form>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Visibility" value={`${data.visibility}%`} hint="share of possible traffic" />
        <MetricCard label="Keywords tracked" value={data.rows.length} />
        <MetricCard label="Improved" value={improved} />
        <MetricCard label="Declined" value={declined} />
      </div>

      <div className="mb-6 card p-5">
        <h3 className="mb-2 font-semibold text-slate-900">Visibility trend (30 days)</h3>
        <Sparkline data={data.visibilityTrend} height={64} />
      </div>

      <Table
        columns={[
          "Keyword",
          { label: "Volume", align: "right" },
          { label: "Current", align: "right" },
          { label: "Best", align: "right" },
          "Trend (30d)",
          "SERP features",
        ]}
      >
        {data.rows.map((r) => (
          <tr key={r.keyword} className="hover:bg-slate-50">
            <td className="px-4 py-2.5 font-medium text-slate-800">{r.keyword}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(r.volume)}</td>
            <td className="px-4 py-2.5 text-right"><PositionDelta current={r.current} previous={r.previous} /></td>
            <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">{r.best}</td>
            <td className="w-40 px-4 py-2.5">
              <Sparkline data={r.history} height={28} width={140} color={r.current <= r.previous ? "#16a34a" : "#dc2626"} />
            </td>
            <td className="px-4 py-2.5 text-xs text-slate-500">{r.features.join(", ") || "—"}</td>
          </tr>
        ))}
      </Table>
      <p className="mt-2 text-xs text-slate-400">Lower position number = higher ranking. Trend line falling = improving.</p>
    </div>
  );
}
