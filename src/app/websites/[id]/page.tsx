"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ScoreGauge, StatusBadge } from "@/components/ui";

interface Crawl {
  id: string;
  status: string;
  score: number;
  pagesCrawled: number;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
}
interface Website {
  id: string;
  name: string;
  url: string;
  maxPages: number;
  crawls: Crawl[];
}

export default function WebsitePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [website, setWebsite] = useState<Website | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/websites/${params.id}`);
    if (res.ok) {
      const data = await res.json();
      setWebsite(data.website);
    }
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  // Poll while any crawl is running.
  useEffect(() => {
    const running = website?.crawls.some((c) => c.status === "RUNNING" || c.status === "QUEUED");
    if (!running) return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [website, load]);

  async function runCrawl() {
    setStarting(true);
    await fetch(`/api/websites/${params.id}/crawl`, { method: "POST" });
    await load();
    setStarting(false);
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!website) return <p className="text-sm text-slate-500">Website not found.</p>;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/site-audit" className="hover:text-brand-600">Site Audit</Link>
        <span>/</span>
        <span className="text-slate-600">{website.name}</span>
      </div>

      <section className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{website.name}</h1>
          <a href={website.url} target="_blank" rel="noreferrer" className="text-sm text-brand-600 hover:underline">
            {website.url}
          </a>
          <p className="mt-1 text-xs text-slate-400">Crawl budget: {website.maxPages} pages</p>
        </div>
        <button className="btn-primary" onClick={runCrawl} disabled={starting}>
          {starting ? "Starting…" : "Run new crawl"}
        </button>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Crawl history</h2>
        {website.crawls.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">
            No crawls yet. Click <strong>Run new crawl</strong> to audit this site.
          </div>
        ) : (
          <div className="space-y-3">
            {website.crawls.map((c) => {
              const running = c.status === "RUNNING" || c.status === "QUEUED";
              const inner = (
                <div className="card flex items-center justify-between p-5 transition hover:border-brand-300 hover:shadow">
                  <div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={c.status} />
                      <span className="text-sm font-medium text-slate-700">
                        {new Date(c.startedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {c.status === "COMPLETED"
                        ? `${c.pagesCrawled} pages crawled`
                        : running
                        ? "Crawling… (auto-refreshing)"
                        : c.error ?? "—"}
                    </div>
                  </div>
                  {c.status === "COMPLETED" && <ScoreGauge score={c.score} size={64} />}
                  {running && (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-500" />
                  )}
                </div>
              );
              return c.status === "COMPLETED" ? (
                <div key={c.id} className="cursor-pointer" onClick={() => router.push(`/crawls/${c.id}`)}>
                  {inner}
                </div>
              ) : (
                <div key={c.id}>{inner}</div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
