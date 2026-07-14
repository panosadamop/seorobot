"use client";

import { useMemo, useState } from "react";
import { PageHeader, Table, BarChart, fmt } from "@/components/tools";
import { domainMetrics, cleanDomain } from "@/lib/market/sim";

export default function CompareDomains() {
  const [input, setInput] = useState("yoursite.com, competitor-a.com, competitor-b.com");
  const [domains, setDomains] = useState(["yoursite.com", "competitor-a.com", "competitor-b.com"]);

  const metrics = useMemo(() => domains.map((d) => domainMetrics(d)), [domains]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const list = input.split(",").map(cleanDomain).filter(Boolean).slice(0, 5);
    if (list.length) setDomains(list);
  }

  const rows: { label: string; key: (m: (typeof metrics)[number]) => number; money?: boolean }[] = [
    { label: "Authority Score", key: (m) => m.authorityScore },
    { label: "Organic Traffic", key: (m) => m.organicTraffic },
    { label: "Organic Keywords", key: (m) => m.organicKeywords },
    { label: "Traffic Cost ($)", key: (m) => m.organicCost, money: true },
    { label: "Backlinks", key: (m) => m.backlinks },
    { label: "Referring Domains", key: (m) => m.referringDomains },
    { label: "Paid Keywords", key: (m) => m.paidKeywords },
  ];

  return (
    <div>
      <PageHeader title="Compare Domains" description="Benchmark up to 5 domains head-to-head across the metrics that matter." />

      <form onSubmit={submit} className="card mb-6 p-4">
        <label className="label">Domains (comma-separated)</label>
        <div className="flex flex-wrap gap-3">
          <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="a.com, b.com, c.com" />
          <button className="btn-primary" type="submit">Compare</button>
        </div>
      </form>

      <div className="mb-6 card p-5">
        <h3 className="mb-3 font-semibold text-slate-900">Organic traffic</h3>
        <BarChart data={metrics.map((m) => ({ label: m.domain.slice(0, 12), value: m.organicTraffic }))} height={160} />
      </div>

      <Table columns={["Metric", ...domains.map((d) => ({ label: d, align: "right" as const }))]}>
        {rows.map((row) => {
          const vals = metrics.map((m) => row.key(m));
          const best = Math.max(...vals);
          return (
            <tr key={row.label} className="hover:bg-slate-50">
              <td className="px-4 py-2.5 font-medium text-slate-700">{row.label}</td>
              {metrics.map((m, i) => {
                const v = row.key(m);
                return (
                  <td key={i} className={`px-4 py-2.5 text-right tabular-nums ${v === best ? "font-semibold text-green-700" : "text-slate-700"}`}>
                    {row.money ? "$" : ""}{fmt(v)}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </Table>
      <p className="mt-2 text-xs text-slate-400">Green = best value in the row.</p>
    </div>
  );
}
