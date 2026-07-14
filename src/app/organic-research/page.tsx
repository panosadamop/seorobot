"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, DiffBar, IntentBadge, PositionDelta, fmt, ToolInput } from "@/components/tools";
import { domainMetrics, organicKeywords } from "@/lib/market/sim";

export default function OrganicResearch() {
  const [domain, setDomain] = useState("example.com");
  const [q, setQ] = useState("");
  const m = domainMetrics(domain);
  const rows = useMemo(() => organicKeywords(domain, 60), [domain]);
  const shown = q ? rows.filter((r) => r.keyword.includes(q.toLowerCase())) : rows;

  return (
    <div>
      <PageHeader title="Organic Rankings" description="Every organic keyword a domain ranks for, with position, volume, and traffic." />
      <ToolInput placeholder="Enter a domain, e.g. example.com" buttonLabel="Search" defaultValue={domain} onSubmit={setDomain} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Organic Keywords" value={fmt(m.organicKeywords)} />
        <MetricCard label="Organic Traffic" value={fmt(m.organicTraffic)} hint="visits / month" />
        <MetricCard label="Top 3 positions" value={fmt(m.keywordDistribution.top3)} />
        <MetricCard label="Traffic Cost" value={`$${fmt(m.organicCost)}`} />
      </div>

      <div className="mb-3 flex items-center justify-between">
        <input className="input max-w-xs" placeholder="Filter keywords…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-sm text-slate-400">{shown.length} keywords</span>
      </div>

      <Table
        columns={[
          "Keyword",
          "Intent",
          { label: "Pos.", align: "right" },
          { label: "Volume", align: "right" },
          { label: "Traffic %", align: "right" },
          { label: "KD", align: "right" },
          { label: "CPC", align: "right" },
          "SERP features",
        ]}
      >
        {shown.map((r) => (
          <tr key={r.keyword} className="hover:bg-slate-50">
            <td className="px-4 py-2.5 font-medium text-slate-800">{r.keyword}</td>
            <td className="px-4 py-2.5"><IntentBadge intent={r.intent} /></td>
            <td className="px-4 py-2.5 text-right"><PositionDelta current={r.position} previous={r.prevPosition} /></td>
            <td className="px-4 py-2.5 text-right tabular-nums">{r.volume.toLocaleString()}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{r.traffic.toLocaleString()}</td>
            <td className="px-4 py-2.5 text-right"><DiffBar value={r.difficulty} /></td>
            <td className="px-4 py-2.5 text-right tabular-nums">${r.cpc.toFixed(2)}</td>
            <td className="px-4 py-2.5 text-xs text-slate-500">{r.features.join(", ") || "—"}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
