"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, fmt, ToolInput } from "@/components/tools";
import { backlinkAudit } from "@/lib/market/sim";

function toxBadge(score: number) {
  if (score >= 60) return { label: "toxic", cls: "bg-red-100 text-red-700" };
  if (score >= 35) return { label: "suspicious", cls: "bg-amber-100 text-amber-700" };
  return { label: "healthy", cls: "bg-green-100 text-green-700" };
}

export default function BacklinkAuditPage() {
  const [domain, setDomain] = useState("example.com");
  const { links, overall } = useMemo(() => backlinkAudit(domain, 40), [domain]);

  const toxic = links.filter((l) => l.toxicityScore >= 60).length;
  const suspicious = links.filter((l) => l.toxicityScore >= 35 && l.toxicityScore < 60).length;

  return (
    <div>
      <PageHeader
        title="Backlink Audit"
        description="Assess your backlink profile for risk. Toxicity indicators are shown transparently — no single black-box penalty score."
      />
      <ToolInput placeholder="Enter your domain, e.g. example.com" buttonLabel="Audit" defaultValue={domain} onSubmit={setDomain} />

      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        Risk is an <strong>indicator</strong>, not a verdict. A high score means &quot;review this
        link,&quot; not &quot;you will be penalized.&quot; Always inspect the reasons before disavowing.
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Overall risk" value={`${overall}/100`} hint={overall >= 50 ? "elevated" : "acceptable"} />
        <MetricCard label="Links analyzed" value={links.length} />
        <MetricCard label="Toxic" value={toxic} hint="score ≥ 60" />
        <MetricCard label="Suspicious" value={suspicious} hint="score 35–59" />
      </div>

      <Table columns={["Source domain", "Anchor", { label: "Auth.", align: "right" }, { label: "Risk", align: "right" }, "Assessment", "Reasons"]}>
        {links.map((l, i) => {
          const b = toxBadge(l.toxicityScore);
          return (
            <tr key={i} className="hover:bg-slate-50">
              <td className="px-4 py-2.5 font-medium text-slate-800">{l.sourceDomain}</td>
              <td className="px-4 py-2.5 text-slate-600">{l.anchor}</td>
              <td className="px-4 py-2.5 text-right tabular-nums">{l.authority}</td>
              <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{l.toxicityScore}</td>
              <td className="px-4 py-2.5"><span className={`badge ${b.cls}`}>{b.label}</span></td>
              <td className="px-4 py-2.5 text-xs text-slate-500">{l.reasons.join("; ") || "—"}</td>
            </tr>
          );
        })}
      </Table>
      <p className="mt-2 text-xs text-slate-400">{fmt(links.length)} links shown (demo sample).</p>
    </div>
  );
}
