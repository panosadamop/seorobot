"use client";

import { useMemo, useState } from "react";
import { PageHeader, Table, fmt, ToolInput } from "@/components/tools";
import { topPages } from "@/lib/market/sim";

export default function TopPagesTool() {
  const [domain, setDomain] = useState("example.com");
  const rows = useMemo(() => topPages(domain, 20), [domain]);
  const maxTraffic = Math.max(...rows.map((r) => r.traffic), 1);

  return (
    <div>
      <PageHeader title="Top Pages" description="The pages driving the most organic traffic for a domain." />
      <ToolInput placeholder="Enter a domain, e.g. example.com" buttonLabel="Search" defaultValue={domain} onSubmit={setDomain} />

      <Table
        columns={[
          "URL",
          { label: "Traffic", align: "right" },
          { label: "Share", align: "right" },
          { label: "Keywords", align: "right" },
          { label: "Backlinks", align: "right" },
        ]}
      >
        {rows.map((r) => (
          <tr key={r.url} className="hover:bg-slate-50">
            <td className="max-w-md truncate px-4 py-2.5">
              <a href={r.url} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">{r.url}</a>
            </td>
            <td className="px-4 py-2.5 text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="h-1.5 w-16 rounded-full bg-slate-100">
                  <span className="block h-1.5 rounded-full bg-brand-400" style={{ width: `${(r.traffic / maxTraffic) * 100}%` }} />
                </span>
                <span className="tabular-nums">{fmt(r.traffic)}</span>
              </div>
            </td>
            <td className="px-4 py-2.5 text-right tabular-nums">{r.trafficShare}%</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(r.keywords)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(r.backlinks)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
