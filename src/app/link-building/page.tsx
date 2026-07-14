"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, DiffBar, ToolInput } from "@/components/tools";
import { linkProspects } from "@/lib/market/sim";

const STATUSES = ["new", "in_progress", "contacted", "won", "rejected"] as const;
const STATUS_STYLES: Record<string, string> = {
  new: "bg-slate-100 text-slate-600",
  in_progress: "bg-blue-100 text-blue-700",
  contacted: "bg-amber-100 text-amber-700",
  won: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

export default function LinkBuilding() {
  const [domain, setDomain] = useState("example.com");
  const base = useMemo(() => linkProspects(domain, 30), [domain]);
  const [statuses, setStatuses] = useState<Record<string, string>>({});

  // Reset per-prospect status when the domain (and hence prospect list) changes.
  useEffect(() => {
    setStatuses({});
  }, [domain]);

  const counts = base.reduce<Record<string, number>>((a, p) => {
    const s = statuses[p.domain] ?? p.status;
    return { ...a, [s]: (a[s] ?? 0) + 1 };
  }, {});

  return (
    <div>
      <PageHeader title="Link Building" description="A prioritized list of outreach prospects, scored by relevance and authority. Track each through your pipeline." />
      <ToolInput placeholder="Enter your domain, e.g. example.com" buttonLabel="Find prospects" defaultValue={domain} onSubmit={setDomain} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Prospects" value={base.length} />
        {STATUSES.map((s) => (
          <MetricCard key={s} label={s.replace("_", " ")} value={counts[s] ?? 0} />
        ))}
      </div>

      <Table
        columns={[
          "Domain",
          { label: "Match", align: "right" },
          { label: "Authority", align: "right" },
          "Type",
          "Contact",
          "Status",
        ]}
      >
        {base.map((p) => {
          const status = statuses[p.domain] ?? p.status;
          return (
            <tr key={p.domain} className="hover:bg-slate-50">
              <td className="px-4 py-2.5 font-medium text-slate-800">{p.domain}</td>
              <td className="px-4 py-2.5 text-right"><DiffBar value={p.matchScore} /></td>
              <td className="px-4 py-2.5 text-right tabular-nums">{p.authority}</td>
              <td className="px-4 py-2.5 text-slate-600">{p.type}</td>
              <td className="px-4 py-2.5 text-brand-600">{p.contactEmail}</td>
              <td className="px-4 py-2.5">
                <select
                  className={`badge border-0 ${STATUS_STYLES[status]}`}
                  value={status}
                  onChange={(e) => setStatuses((s) => ({ ...s, [p.domain]: e.target.value }))}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                </select>
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
