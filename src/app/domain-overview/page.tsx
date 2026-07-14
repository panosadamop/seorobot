"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader, MetricCard, Sparkline, BarChart, fmt, ToolInput } from "@/components/tools";
import { domainMetrics } from "@/lib/market/sim";

export default function DomainOverview() {
  const [domain, setDomain] = useState("example.com");
  const m = domainMetrics(domain);
  const dist = m.keywordDistribution;
  const distData = [
    { label: "Top 3", value: dist.top3 },
    { label: "4–10", value: dist.top10 },
    { label: "11–20", value: dist.top20 },
    { label: "21–100", value: dist.top100 },
  ];

  return (
    <div>
      <PageHeader title="Domain Overview" description="A complete snapshot of any domain's organic and paid search presence." />
      <ToolInput placeholder="Enter a domain, e.g. example.com" buttonLabel="Search" defaultValue={domain} onSubmit={setDomain} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Authority Score" value={`${m.authorityScore}`} hint="0–100" />
        <MetricCard label="Organic Traffic" value={fmt(m.organicTraffic)} hint="visits / month" />
        <MetricCard label="Organic Keywords" value={fmt(m.organicKeywords)} />
        <MetricCard label="Traffic Cost" value={`$${fmt(m.organicCost)}`} hint="equivalent PPC value" />
        <MetricCard label="Backlinks" value={fmt(m.backlinks)} />
        <MetricCard label="Referring Domains" value={fmt(m.referringDomains)} />
        <MetricCard label="Paid Keywords" value={fmt(m.paidKeywords)} />
        <MetricCard label="Branded Traffic" value={`${m.branded}%`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-2 font-semibold text-slate-900">Organic traffic trend</h3>
          <p className="mb-3 text-xs text-slate-400">Estimated monthly organic visits, last 12 months</p>
          <BarChart data={m.trafficTrend} height={160} />
        </div>
        <div className="card p-5">
          <h3 className="mb-3 font-semibold text-slate-900">Keyword positions</h3>
          <div className="space-y-2">
            {distData.map((d) => (
              <div key={d.label} className="flex items-center justify-between text-sm">
                <span className="text-slate-500">{d.label}</span>
                <span className="font-medium text-slate-800">{fmt(d.value)}</span>
              </div>
            ))}
          </div>
          <h3 className="mb-2 mt-5 font-semibold text-slate-900">Top countries</h3>
          <div className="space-y-1">
            {m.topCountries.map((c) => (
              <div key={c.country} className="flex items-center gap-2 text-sm">
                <span className="w-32 truncate text-slate-500">{c.country}</span>
                <span className="h-2 flex-1 rounded-full bg-slate-100">
                  <span className="block h-2 rounded-full bg-brand-400" style={{ width: `${c.share}%` }} />
                </span>
                <span className="w-8 text-right text-xs text-slate-500">{c.share}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link href="/organic-research" className="btn-ghost">View organic rankings →</Link>
        <Link href="/top-pages" className="btn-ghost">Top pages →</Link>
        <Link href="/referring-domains" className="btn-ghost">Referring domains →</Link>
      </div>
    </div>
  );
}
