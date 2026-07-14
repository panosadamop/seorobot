"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader, MetricCard, BarChart, DiffBar, IntentBadge, fmt, ToolInput } from "@/components/tools";
import { keywordOverview } from "@/lib/market/sim";

export default function KeywordOverviewPage() {
  const [keyword, setKeyword] = useState("seo tools");
  const k = keywordOverview(keyword);

  return (
    <div>
      <PageHeader title="Keyword Overview" description="Search volume, difficulty, intent, CPC, and SERP features for any keyword." />
      <ToolInput placeholder="Enter a keyword, e.g. seo tools" buttonLabel="Analyze" defaultValue={keyword} onSubmit={setKeyword} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Volume (US)" value={fmt(k.volume)} hint="searches / month" />
        <MetricCard label="Global Volume" value={fmt(k.globalVolume)} />
        <MetricCard label="Keyword Difficulty" value={`${k.difficulty}%`} hint={k.difficulty >= 66 ? "hard" : k.difficulty >= 36 ? "possible" : "easy"} />
        <MetricCard label="CPC" value={`$${k.cpc.toFixed(2)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-2 font-semibold text-slate-900">Search volume trend</h3>
          <p className="mb-3 text-xs text-slate-400">Last 12 months</p>
          <BarChart data={k.trend} height={150} />
        </div>
        <div className="card space-y-4 p-5">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">Intent</div>
            <div className="mt-1 flex items-center gap-2">
              <IntentBadge intent={k.intent} />
              <span className="text-sm capitalize text-slate-700">{k.intent}</span>
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">Difficulty</div>
            <div className="mt-1"><DiffBar value={k.difficulty} /></div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">Competition (paid)</div>
            <div className="mt-1 text-sm capitalize text-slate-700">{k.competition} ({k.competitionIndex})</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">Results</div>
            <div className="mt-1 text-sm text-slate-700">{k.results.toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div className="mt-6 card p-5">
        <h3 className="mb-2 font-semibold text-slate-900">SERP features</h3>
        {k.features.length ? (
          <div className="flex flex-wrap gap-2">
            {k.features.map((f) => (
              <span key={f} className="badge bg-slate-100 text-slate-600">{f}</span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No special SERP features detected.</p>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <Link href="/keyword-magic" className="btn-ghost">Find more keyword ideas →</Link>
        <Link href="/keyword-strategy" className="btn-ghost">Build a keyword strategy →</Link>
      </div>
    </div>
  );
}
