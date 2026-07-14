"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ScoreGauge } from "@/components/ui";
import { PageHeader, MetricCard, Sparkline, fmt, useMounted } from "@/components/tools";
import { domainMetrics, serpSensor } from "@/lib/market/sim";

interface Website {
  id: string;
  name: string;
  url: string;
  crawls: { id: string; status: string; score: number; pagesCrawled: number; startedAt: string }[];
}

const TOOLS: { group: string; items: { label: string; href: string; desc: string }[] }[] = [
  {
    group: "Competitive Research",
    items: [
      { label: "Domain Overview", href: "/domain-overview", desc: "Traffic, keywords, and authority for any domain" },
      { label: "Organic Rankings", href: "/organic-research", desc: "Every keyword a domain ranks for" },
      { label: "Keyword Gap", href: "/keyword-gap", desc: "Compare keyword portfolios vs competitors" },
      { label: "Backlink Gap", href: "/backlink-gap", desc: "Find link sources you're missing" },
    ],
  },
  {
    group: "Keyword Research",
    items: [
      { label: "Keyword Overview", href: "/keyword-overview", desc: "Volume, difficulty, intent for a keyword" },
      { label: "Keyword Magic Tool", href: "/keyword-magic", desc: "Thousands of keyword ideas" },
      { label: "Keyword Strategy Builder", href: "/keyword-strategy", desc: "Group keywords into topic clusters" },
    ],
  },
  {
    group: "Content & Links",
    items: [
      { label: "SEO Writing Assistant", href: "/writing-assistant", desc: "Score and improve your content" },
      { label: "Topic Research", href: "/topic-research", desc: "Content ideas and questions" },
      { label: "Backlink Audit", href: "/backlink-audit", desc: "Assess link toxicity risk" },
    ],
  },
];

export default function Dashboard() {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const mounted = useMounted();

  useEffect(() => {
    fetch("/api/websites")
      .then((r) => r.json())
      .then((d) => setWebsites(d.websites ?? []))
      .finally(() => setLoading(false));
  }, []);

  const sensor = serpSensor();
  // A demo "featured" domain snapshot so the dashboard is populated on first load.
  const featured = domainMetrics(websites[0]?.url ?? "example.com");
  const completed = websites.flatMap((w) => w.crawls.filter((c) => c.status === "COMPLETED"));
  const avgScore = completed.length ? Math.round(completed.reduce((s, c) => s + c.score, 0) / completed.length) : null;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your SEO & digital-marketing command center. Jump into any tool below."
        right={
          <Link href="/site-audit" className="btn-primary">
            + Run a Site Audit
          </Link>
        }
      />

      {/* Top metrics */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Projects" value={loading ? "…" : websites.length} hint="Websites under audit" />
        <MetricCard label="Avg. site health" value={avgScore === null ? "—" : `${avgScore}/100`} hint={`${completed.length} completed crawls`} />
        <MetricCard label="SERP volatility" value={mounted ? sensor.volatility.toFixed(1) : "—"} hint={mounted ? `${sensor.level} — last 24h (simulated)` : "loading…"} />
        <MetricCard label="Featured domain KW" value={fmt(featured.organicKeywords)} hint={`${featured.domain} (simulated)`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Projects column */}
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Your projects</h2>
            <Link href="/site-audit" className="text-sm text-brand-600 hover:underline">View all →</Link>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500">Loading…</p>
          ) : websites.length === 0 ? (
            <div className="card p-8 text-center text-slate-500">
              No projects yet.{" "}
              <Link href="/site-audit" className="text-brand-600 hover:underline">Run your first Site Audit →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {websites.slice(0, 5).map((w) => {
                const latest = w.crawls.find((c) => c.status === "COMPLETED") ?? w.crawls[0];
                return (
                  <Link key={w.id} href={`/websites/${w.id}`} className="card flex items-center justify-between p-4 transition hover:border-brand-300 hover:shadow">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900">{w.name}</div>
                      <div className="truncate text-sm text-slate-500">{w.url}</div>
                    </div>
                    {latest && latest.status === "COMPLETED" ? (
                      <ScoreGauge score={latest.score} size={56} />
                    ) : (
                      <span className="text-xs text-slate-400">{latest?.status.toLowerCase() ?? "no crawl"}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Sensor card */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">SERP Sensor</h2>
          <div className="card p-5">
            {mounted ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold text-slate-900">{sensor.volatility.toFixed(1)}</span>
                  <span className="badge bg-amber-100 text-amber-700">{sensor.level}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">Overall volatility (0–10), last 14 days</p>
                <div className="mt-3">
                  <Sparkline data={sensor.categories[0].history} color="#d97706" />
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400">Loading…</p>
            )}
            <Link href="/sensor" className="mt-3 inline-block text-sm text-brand-600 hover:underline">
              Open Sensor →
            </Link>
          </div>
        </section>
      </div>

      {/* Tool grid */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">All tools</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {TOOLS.map((g) => (
            <div key={g.group}>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{g.group}</div>
              <div className="space-y-2">
                {g.items.map((t) => (
                  <Link key={t.href} href={t.href} className="card block p-3 transition hover:border-brand-300 hover:shadow">
                    <div className="text-sm font-medium text-slate-800">{t.label}</div>
                    <div className="text-xs text-slate-500">{t.desc}</div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
