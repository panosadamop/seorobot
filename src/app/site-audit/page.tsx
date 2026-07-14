"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ScoreGauge, StatusBadge } from "@/components/ui";
import { PageHeader } from "@/components/tools";

interface Crawl {
  id: string;
  status: string;
  score: number;
  pagesCrawled: number;
  startedAt: string;
}
interface Website {
  id: string;
  name: string;
  url: string;
  maxPages: number;
  crawls: Crawl[];
}

export default function SiteAuditPage() {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [maxPages, setMaxPages] = useState(30);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/websites");
    const data = await res.json();
    setWebsites(data.websites ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function addWebsite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, maxPages: Number(maxPages) }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error === "validation_error" ? "Please enter a valid name and URL." : "Failed to add website.");
      }
      setName("");
      setUrl("");
      setMaxPages(30);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Site Audit"
        description="Add a website and run a live crawl to audit its technical SEO health. This tool fetches and analyzes real pages."
        live
      />

      <section className="card mb-8 p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Add a website</h2>
        <form onSubmit={addWebsite} className="grid gap-4 sm:grid-cols-[1fr_1.5fr_auto_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input id="name" className="input" placeholder="My site" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="url">URL</label>
            <input id="url" className="input" type="url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="maxPages">Max pages</label>
            <input id="maxPages" className="input w-24" type="number" min={1} max={200} value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))} />
          </div>
          <button className="btn-primary" disabled={submitting}>{submitting ? "Adding…" : "Add website"}</button>
        </form>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </section>

      <section className="space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : websites.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">No websites yet. Add one above to get started.</div>
        ) : (
          websites.map((w) => {
            const latest = w.crawls[0];
            return (
              <Link key={w.id} href={`/websites/${w.id}`} className="card flex items-center justify-between p-5 transition hover:border-brand-300 hover:shadow">
                <div>
                  <div className="font-semibold text-slate-900">{w.name}</div>
                  <div className="text-sm text-slate-500">{w.url}</div>
                  <div className="mt-1 text-xs text-slate-400">
                    {latest ? `Last crawl: ${new Date(latest.startedAt).toLocaleString()} · ${latest.pagesCrawled} pages` : "No crawls yet"}
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  {latest && <StatusBadge status={latest.status} />}
                  {latest && latest.status === "COMPLETED" ? <ScoreGauge score={latest.score} size={72} /> : <span className="text-sm text-slate-400">—</span>}
                </div>
              </Link>
            );
          })
        )}
      </section>
    </div>
  );
}
