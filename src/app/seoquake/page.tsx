"use client";

import { useState } from "react";
import { PageHeader } from "@/components/tools";
import { domainMetrics, cleanDomain } from "@/lib/market/sim";

interface Result {
  page: {
    url: string;
    statusCode: number;
    title: string | null;
    titleLength: number;
    metaDescription?: string | null;
    metaDescLength: number;
    canonical: string | null;
    metaRobots: string | null;
    h1Count: number;
    h2Count: number;
    wordCount: number;
    imagesTotal: number;
    imagesNoAlt: number;
    hasViewport: boolean;
    hasOpenGraph: boolean;
    hasStructuredData: boolean;
    structuredDataTypes: string;
  };
  linkStats: { internal: number; external: number; total: number };
}

function Row({ label, value, ok }: { label: string; value: React.ReactNode; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className={`font-medium ${ok === undefined ? "text-slate-800" : ok ? "text-green-600" : "text-red-600"}`}>
        {value}
      </span>
    </div>
  );
}

export default function SEOquake() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/tools/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const dm = result ? domainMetrics(cleanDomain(result.page.url)) : null;

  return (
    <div>
      <PageHeader title="SEOquake" description="An instant SEO diagnostic for any page — the classic on-page + domain snapshot." live />

      <form onSubmit={run} className="card mb-6 flex flex-wrap gap-3 p-4">
        <input className="input flex-1" type="url" placeholder="https://example.com/page" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <button className="btn-primary" disabled={loading}>{loading ? "Loading…" : "Run diagnostic"}</button>
      </form>

      {error && <div className="card mb-6 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 font-semibold text-slate-900">Page (live)</h3>
            <Row label="HTTP status" value={result.page.statusCode} ok={result.page.statusCode < 400} />
            <Row label="Title" value={result.page.title ? `${result.page.titleLength} chars` : "missing"} ok={result.page.titleLength >= 20 && result.page.titleLength <= 60} />
            <Row label="Meta description" value={result.page.metaDescLength ? `${result.page.metaDescLength} chars` : "missing"} ok={result.page.metaDescLength >= 70 && result.page.metaDescLength <= 160} />
            <Row label="Canonical" value={result.page.canonical ? "present" : "missing"} ok={!!result.page.canonical} />
            <Row label="Meta robots" value={result.page.metaRobots || "default (index,follow)"} />
            <Row label="H1 tags" value={result.page.h1Count} ok={result.page.h1Count === 1} />
            <Row label="H2 tags" value={result.page.h2Count} />
            <Row label="Word count" value={result.page.wordCount.toLocaleString()} ok={result.page.wordCount >= 300} />
            <Row label="Viewport meta" value={result.page.hasViewport ? "yes" : "no"} ok={result.page.hasViewport} />
            <Row label="Open Graph" value={result.page.hasOpenGraph ? "yes" : "no"} ok={result.page.hasOpenGraph} />
            <Row label="Structured data" value={result.page.hasStructuredData ? result.page.structuredDataTypes || "yes" : "none"} ok={result.page.hasStructuredData} />
          </div>

          <div className="space-y-6">
            <div className="card p-5">
              <h3 className="mb-3 font-semibold text-slate-900">Links (live)</h3>
              <Row label="Internal links" value={result.linkStats.internal} />
              <Row label="External links" value={result.linkStats.external} />
              <Row label="Images" value={`${result.page.imagesTotal} (${result.page.imagesNoAlt} without alt)`} ok={result.page.imagesNoAlt === 0} />
            </div>
            {dm && (
              <div className="card p-5">
                <h3 className="mb-1 font-semibold text-slate-900">Domain snapshot</h3>
                <p className="mb-3 text-xs text-amber-600">Simulated demo metrics</p>
                <Row label="Authority Score" value={dm.authorityScore} />
                <Row label="Organic keywords" value={dm.organicKeywords.toLocaleString()} />
                <Row label="Organic traffic" value={dm.organicTraffic.toLocaleString()} />
                <Row label="Backlinks" value={dm.backlinks.toLocaleString()} />
                <Row label="Referring domains" value={dm.referringDomains.toLocaleString()} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
