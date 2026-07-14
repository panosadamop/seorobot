"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, fmt, ToolInput } from "@/components/tools";
import { trafficInsights } from "@/lib/market/sim";

function mmss(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function TrafficInsights() {
  const [domain, setDomain] = useState("example.com");
  const { pages, notProvidedRecovered } = useMemo(() => trafficInsights(domain, 20), [domain]);

  const totalSessions = pages.reduce((s, p) => s + p.sessions, 0);
  const totalUsers = pages.reduce((s, p) => s + p.users, 0);
  const avgBounce = Math.round(pages.reduce((s, p) => s + p.bounceRate, 0) / (pages.length || 1));
  const totalGoals = pages.reduce((s, p) => s + p.goals, 0);

  return (
    <div>
      <PageHeader
        title="Organic Traffic Insights"
        description='Joins analytics sessions with organic landing pages — including recovered "(not provided)" keywords.'
      />
      <ToolInput placeholder="Enter a domain, e.g. example.com" buttonLabel="Analyze" defaultValue={domain} onSubmit={setDomain} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Sessions" value={fmt(totalSessions)} hint="last 30 days" />
        <MetricCard label="Users" value={fmt(totalUsers)} />
        <MetricCard label="Avg. bounce rate" value={`${avgBounce}%`} />
        <MetricCard label='"(not provided)" recovered' value={`${notProvidedRecovered}%`} hint="keywords mapped to pages" />
      </div>

      <Table
        columns={[
          "Landing page",
          { label: "Sessions", align: "right" },
          { label: "Users", align: "right" },
          { label: "New", align: "right" },
          { label: "Bounce", align: "right" },
          { label: "Avg. time", align: "right" },
          { label: "Goals", align: "right" },
          { label: "Keywords", align: "right" },
        ]}
      >
        {pages.map((p) => (
          <tr key={p.url} className="hover:bg-slate-50">
            <td className="max-w-xs truncate px-4 py-2.5">
              <a href={p.url} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">{p.url}</a>
            </td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(p.sessions)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(p.users)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(p.newUsers)}</td>
            <td className={`px-4 py-2.5 text-right tabular-nums ${p.bounceRate > 70 ? "text-red-600" : ""}`}>{p.bounceRate}%</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{mmss(p.avgDurationSec)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{p.goals}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(p.keywords)}</td>
          </tr>
        ))}
      </Table>
      <p className="mt-2 text-xs text-slate-400">Total goal completions: {fmt(totalGoals)}.</p>
    </div>
  );
}
