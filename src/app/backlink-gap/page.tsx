"use client";

import { useMemo, useState } from "react";
import { PageHeader, Table, DiffBar } from "@/components/tools";
import { backlinkGap, cleanDomain } from "@/lib/market/sim";

export default function BacklinkGap() {
  const [you, setYou] = useState("yoursite.com");
  const [comps, setComps] = useState("competitor-a.com, competitor-b.com");
  const [onlyMissing, setOnlyMissing] = useState(true);

  const { domains, rows } = useMemo(() => {
    const competitors = comps.split(",").map(cleanDomain).filter(Boolean).slice(0, 3);
    const all = [cleanDomain(you), ...competitors];
    return { domains: all, rows: backlinkGap(you, competitors) };
  }, [you, comps]);

  const shown = onlyMissing ? rows.filter((r) => r.status === "missing") : rows;

  return (
    <div>
      <PageHeader title="Backlink Gap" description="Discover domains that link to your competitors but not to you — prime outreach targets." />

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

      <label className="mb-3 flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
        Show only domains I&apos;m missing ({rows.filter((r) => r.status === "missing").length})
      </label>

      <Table
        columns={[
          "Referring domain",
          { label: "Authority", align: "right" },
          "Category",
          ...domains.map((d) => ({ label: d.slice(0, 14), align: "right" as const })),
        ]}
      >
        {shown.map((r) => (
          <tr key={r.domain} className="hover:bg-slate-50">
            <td className="px-4 py-2.5 font-medium text-slate-800">{r.domain}</td>
            <td className="px-4 py-2.5 text-right"><DiffBar value={r.authority} /></td>
            <td className="px-4 py-2.5 text-slate-500">{r.category}</td>
            {domains.map((d) => (
              <td key={d} className="px-4 py-2.5 text-center">
                {r.linksTo[d] ? <span className="text-green-600">✓</span> : <span className="text-slate-300">—</span>}
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </div>
  );
}
