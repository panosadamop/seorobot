"use client";

import { useMemo, useState } from "react";
import { PageHeader, DiffBar, IntentBadge, fmt, ToolInput } from "@/components/tools";
import { keywordIdeas } from "@/lib/market/sim";

export default function KeywordStrategy() {
  const [seed, setSeed] = useState("email marketing");
  const clusters = useMemo(() => {
    const ideas = keywordIdeas(seed, 80);
    const byGroup = new Map<string, typeof ideas>();
    for (const k of ideas) byGroup.set(k.group, [...(byGroup.get(k.group) ?? []), k]);
    return Array.from(byGroup.entries())
      .map(([group, items]) => {
        const sorted = [...items].sort((a, b) => b.volume - a.volume);
        return {
          group,
          pillar: sorted[0],
          supporting: sorted.slice(1, 7),
          totalVolume: items.reduce((s, k) => s + k.volume, 0),
          avgDifficulty: Math.round(items.reduce((s, k) => s + k.difficulty, 0) / items.length),
        };
      })
      .sort((a, b) => b.totalVolume - a.totalVolume);
  }, [seed]);

  return (
    <div>
      <PageHeader title="Keyword Strategy Builder" description="Organize keyword ideas into topic clusters: a pillar page plus supporting content for each theme." />
      <ToolInput placeholder="Enter a topic, e.g. email marketing" buttonLabel="Build strategy" defaultValue={seed} onSubmit={setSeed} />

      <div className="space-y-4">
        {clusters.map((c) => (
          <div key={c.group} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs uppercase tracking-wide text-slate-400">Topic cluster</div>
                <h3 className="text-lg font-semibold capitalize text-slate-900">
                  {c.pillar.keyword}
                </h3>
              </div>
              <div className="flex gap-6 text-sm">
                <div className="text-right">
                  <div className="text-xs text-slate-400">Total volume</div>
                  <div className="font-semibold text-slate-800">{fmt(c.totalVolume)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Avg. difficulty</div>
                  <div className="font-semibold text-slate-800">{c.avgDifficulty}%</div>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-brand-100 bg-brand-50 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="badge bg-brand-500 text-white">Pillar page</span>
                  <span className="ml-2 font-medium text-slate-800">{c.pillar.keyword}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <IntentBadge intent={c.pillar.intent} />
                  <span className="tabular-nums">{fmt(c.pillar.volume)}/mo</span>
                  <DiffBar value={c.pillar.difficulty} />
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                Supporting articles
              </div>
              <ul className="divide-y divide-slate-100">
                {c.supporting.map((s) => (
                  <li key={s.keyword} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-slate-700">{s.keyword}</span>
                    <span className="flex items-center gap-3 text-slate-500">
                      <IntentBadge intent={s.intent} />
                      <span className="tabular-nums">{fmt(s.volume)}/mo</span>
                      <DiffBar value={s.difficulty} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
