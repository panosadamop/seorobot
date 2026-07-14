"use client";

import { useMemo, useState } from "react";
import { PageHeader, Table, DiffBar, IntentBadge, fmt } from "@/components/tools";
import { keywordGap, cleanDomain } from "@/lib/market/sim";

const STATUS_STYLES: Record<string, string> = {
  missing: "bg-red-100 text-red-700",
  weak: "bg-amber-100 text-amber-700",
  shared: "bg-slate-100 text-slate-600",
  strong: "bg-green-100 text-green-700",
};

export default function KeywordGap() {
  const [you, setYou] = useState("yoursite.com");
  const [comps, setComps] = useState("competitor-a.com, competitor-b.com");
  const [filter, setFilter] = useState<string>("all");

  const { domains, rows } = useMemo(() => {
    const competitors = comps.split(",").map(cleanDomain).filter(Boolean).slice(0, 3);
    const all = [cleanDomain(you), ...competitors];
    return { domains: all, rows: keywordGap(you, competitors) };
  }, [you, comps]);

  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);
  const counts = rows.reduce<Record<string, number>>((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {});

  return (
    <div>
      <PageHeader title="Keyword Gap" description="Find keywords your competitors rank for that you're missing, weak on, or already winning." />

      <div className="card mb-6 grid gap-4 p-4 sm:grid-cols-2">
        <div>
          <label className="label">Your domain</label>
          <input className="input" value={you} onChange={(e) => setYou(e.target.value)} />
        </div>
        <div>
          <label className="label">Competitors (comma-separated)</label>
          <input className="input" value={comps} onChange={(e) => setComps(e.target.value)} />
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {["all", "missing", "weak", "shared", "strong"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`badge border ${filter === s ? "border-brand-400 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-500"}`}
          >
            {s}{s !== "all" && counts[s] ? ` (${counts[s]})` : ""}
          </button>
        ))}
      </div>

      <Table
        columns={[
          "Keyword",
          "Status",
          "Intent",
          { label: "Volume", align: "right" },
          { label: "KD", align: "right" },
          ...domains.map((d) => ({ label: d.slice(0, 14), align: "right" as const })),
        ]}
      >
        {shown.map((r) => (
          <tr key={r.keyword} className="hover:bg-slate-50">
            <td className="px-4 py-2.5 font-medium text-slate-800">{r.keyword}</td>
            <td className="px-4 py-2.5"><span className={`badge ${STATUS_STYLES[r.status]}`}>{r.status}</span></td>
            <td className="px-4 py-2.5"><IntentBadge intent={r.intent} /></td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(r.volume)}</td>
            <td className="px-4 py-2.5 text-right"><DiffBar value={r.difficulty} /></td>
            {domains.map((d) => (
              <td key={d} className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                {r.positions[d] ?? "—"}
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </div>
  );
}
