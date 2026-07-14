"use client";

import { useMemo, useState } from "react";
import { PageHeader, Table, fmt, ToolInput } from "@/components/tools";
import { domainMetrics, cleanDomain } from "@/lib/market/sim";

// "Semrush Rank" — a global ranking of domains by organic traffic. We build a
// deterministic leaderboard of well-known-style demo domains plus the searched
// one, ranked by simulated organic traffic.
const SEED_DOMAINS = [
  "google.com", "youtube.com", "amazon.com", "wikipedia.org", "facebook.com",
  "reddit.com", "instagram.com", "linkedin.com", "apple.com", "microsoft.com",
  "netflix.com", "nytimes.com", "cnn.com", "bbc.com", "shopify.com",
  "wordpress.org", "github.com", "stackoverflow.com", "medium.com", "quora.com",
];

export default function SemrushRank() {
  const [domain, setDomain] = useState("");

  const leaderboard = useMemo(() => {
    const set = new Set(SEED_DOMAINS);
    if (domain) set.add(cleanDomain(domain));
    return Array.from(set)
      .map((d) => ({ domain: d, m: domainMetrics(d) }))
      .sort((a, b) => b.m.organicTraffic - a.m.organicTraffic)
      .map((row, i) => ({ ...row, rank: i + 1 }));
  }, [domain]);

  const searched = domain ? cleanDomain(domain) : null;

  return (
    <div>
      <PageHeader title="Semrush Rank" description="A global leaderboard of domains ranked by estimated organic search traffic." />
      <ToolInput placeholder="Add a domain to the ranking, e.g. example.com" buttonLabel="Add & rank" onSubmit={setDomain} />

      <Table
        columns={[
          { label: "Rank", align: "left" },
          "Domain",
          { label: "Authority", align: "right" },
          { label: "Organic Traffic", align: "right" },
          { label: "Keywords", align: "right" },
          { label: "Backlinks", align: "right" },
        ]}
      >
        {leaderboard.map((row) => (
          <tr key={row.domain} className={`hover:bg-slate-50 ${row.domain === searched ? "bg-brand-50" : ""}`}>
            <td className="px-4 py-2.5 font-bold text-slate-400">#{row.rank}</td>
            <td className="px-4 py-2.5 font-medium text-slate-800">{row.domain}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{row.m.authorityScore}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(row.m.organicTraffic)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(row.m.organicKeywords)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(row.m.backlinks)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
