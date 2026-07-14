"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, DiffBar, IntentBadge, fmt, ToolInput } from "@/components/tools";
import { keywordIdeas, INTENTS } from "@/lib/market/sim";

export default function KeywordMagic() {
  const [seed, setSeed] = useState("marketing");
  const [match, setMatch] = useState("");
  const [intent, setIntent] = useState("all");
  const [sort, setSort] = useState<"volume" | "difficulty">("volume");

  const ideas = useMemo(() => keywordIdeas(seed, 80), [seed]);
  const shown = useMemo(() => {
    let r = ideas;
    if (match) r = r.filter((k) => k.keyword.includes(match.toLowerCase()));
    if (intent !== "all") r = r.filter((k) => k.intent === intent);
    return [...r].sort((a, b) => (sort === "volume" ? b.volume - a.volume : a.difficulty - b.difficulty));
  }, [ideas, match, intent, sort]);

  const totalVolume = shown.reduce((s, k) => s + k.volume, 0);

  return (
    <div>
      <PageHeader title="Keyword Magic Tool" description="Generate thousands of keyword ideas from a single seed, with metrics and filters." />
      <ToolInput placeholder="Enter a seed keyword, e.g. marketing" buttonLabel="Get ideas" defaultValue={seed} onSubmit={setSeed} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricCard label="Ideas" value={fmt(ideas.length)} hint="(demo caps at 80)" />
        <MetricCard label="Total volume" value={fmt(totalVolume)} hint="filtered result" />
        <MetricCard label="Avg. difficulty" value={`${Math.round(shown.reduce((s, k) => s + k.difficulty, 0) / (shown.length || 1))}%`} />
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" placeholder="Filter by word…" value={match} onChange={(e) => setMatch(e.target.value)} />
        <select className="input w-auto" value={intent} onChange={(e) => setIntent(e.target.value)}>
          <option value="all">All intents</option>
          {INTENTS.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as "volume" | "difficulty")}>
          <option value="volume">Sort: volume</option>
          <option value="difficulty">Sort: easiest first</option>
        </select>
        <span className="text-sm text-slate-400">{shown.length} keywords</span>
      </div>

      <Table
        columns={[
          "Keyword",
          "Intent",
          { label: "Volume", align: "right" },
          { label: "KD", align: "right" },
          { label: "CPC", align: "right" },
          "SERP features",
        ]}
      >
        {shown.map((k) => (
          <tr key={k.keyword} className="hover:bg-slate-50">
            <td className="px-4 py-2.5 font-medium text-slate-800">{k.keyword}</td>
            <td className="px-4 py-2.5"><IntentBadge intent={k.intent} /></td>
            <td className="px-4 py-2.5 text-right tabular-nums">{k.volume.toLocaleString()}</td>
            <td className="px-4 py-2.5 text-right"><DiffBar value={k.difficulty} /></td>
            <td className="px-4 py-2.5 text-right tabular-nums">${k.cpc.toFixed(2)}</td>
            <td className="px-4 py-2.5 text-xs text-slate-500">{k.features.join(", ") || "—"}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
