"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard, Table, DiffBar, fmt, ToolInput } from "@/components/tools";
import { domainMetrics, referringDomains, backlinks } from "@/lib/market/sim";

export default function ReferringDomainsPage() {
  const [domain, setDomain] = useState("example.com");
  const [tab, setTab] = useState<"domains" | "backlinks">("domains");
  const m = useMemo(() => domainMetrics(domain), [domain]);
  const domains = useMemo(() => referringDomains(domain, 40), [domain]);
  const links = useMemo(() => backlinks(domain, 50), [domain]);

  return (
    <div>
      <PageHeader title="Referring Domains" description="The domains and pages linking to a site, with authority and link attributes." />
      <ToolInput placeholder="Enter a domain, e.g. example.com" buttonLabel="Search" defaultValue={domain} onSubmit={setDomain} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Referring Domains" value={fmt(m.referringDomains)} />
        <MetricCard label="Backlinks" value={fmt(m.backlinks)} />
        <MetricCard label="Authority Score" value={m.authorityScore} />
        <MetricCard label="Follow ratio" value={`${Math.round((domains.filter((d) => d.follow).length / domains.length) * 100)}%`} />
      </div>

      <div className="mb-3 flex gap-1 border-b border-slate-200">
        {(["domains", "backlinks"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium ${tab === t ? "border-b-2 border-brand-500 text-brand-600" : "text-slate-500"}`}
          >
            {t === "domains" ? "Referring domains" : "Backlinks"}
          </button>
        ))}
      </div>

      {tab === "domains" ? (
        <Table columns={["Domain", { label: "Authority", align: "right" }, { label: "Backlinks", align: "right" }, "Category", "First seen", "Type"]}>
          {domains.map((d) => (
            <tr key={d.domain} className="hover:bg-slate-50">
              <td className="px-4 py-2.5 font-medium text-slate-800">{d.domain}</td>
              <td className="px-4 py-2.5 text-right"><DiffBar value={d.authority} /></td>
              <td className="px-4 py-2.5 text-right tabular-nums">{fmt(d.backlinks)}</td>
              <td className="px-4 py-2.5 text-slate-500">{d.category}</td>
              <td className="px-4 py-2.5 text-slate-500">{d.firstSeen}</td>
              <td className="px-4 py-2.5">
                <span className={`badge ${d.follow ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>{d.follow ? "follow" : "nofollow"}</span>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Table columns={["Source page", "Anchor", "Target", { label: "Auth.", align: "right" }, "Type", "First seen"]}>
          {links.map((l, i) => (
            <tr key={i} className={`hover:bg-slate-50 ${l.lost ? "opacity-50" : ""}`}>
              <td className="max-w-xs truncate px-4 py-2.5 text-brand-600">{l.sourceUrl}</td>
              <td className="px-4 py-2.5 text-slate-700">{l.anchor}</td>
              <td className="max-w-[10rem] truncate px-4 py-2.5 text-slate-500">{l.targetUrl}</td>
              <td className="px-4 py-2.5 text-right tabular-nums">{l.authority}</td>
              <td className="px-4 py-2.5"><span className="badge bg-slate-100 text-slate-600">{l.type}</span></td>
              <td className="px-4 py-2.5 text-slate-500">{l.firstSeen}{l.lost && " (lost)"}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
