"use client";

import { useState } from "react";
import { PageHeader, MetricCard } from "@/components/tools";
import { SeverityBadge, ScoreGauge } from "@/components/ui";
import { FIX_GUIDES } from "@/lib/seo/fixGuides";

interface Finding {
  ruleId: string;
  category: string;
  severity: string;
  title: string;
  detail: string;
}
interface Result {
  page: {
    url: string;
    statusCode: number;
    title: string | null;
    titleLength: number;
    metaDescLength: number;
    h1Count: number;
    h2Count: number;
    wordCount: number;
    imagesTotal: number;
    imagesNoAlt: number;
    hasViewport: boolean;
    hasOpenGraph: boolean;
    hasStructuredData: boolean;
    structuredDataTypes: string;
    responseMs: number;
  };
  findings: Finding[];
  linkStats: { internal: number; external: number; total: number };
}

const WEIGHT: Record<string, number> = { critical: 15, high: 8, medium: 4, low: 1.5, info: 0 };

export default function OnPageChecker() {
  const [url, setUrl] = useState("");
  const [keywords, setKeywords] = useState("");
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

  const score = result
    ? Math.max(0, Math.min(100, Math.round(100 - result.findings.reduce((s, f) => s + (WEIGHT[f.severity] ?? 0), 0) * 2.4)))
    : 0;

  const kwList = keywords.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
  const kwInTitle = result && result.page.title ? kwList.filter((k) => result.page.title!.toLowerCase().includes(k)) : [];

  return (
    <div>
      <PageHeader title="On Page SEO Checker" description="Fetches a live URL and checks its on-page SEO against best practices." live />

      <form onSubmit={run} className="card mb-6 grid gap-4 p-4 sm:grid-cols-[2fr_1.5fr_auto]">
        <div>
          <label className="label">Page URL</label>
          <input className="input" type="url" placeholder="https://example.com/page" value={url} onChange={(e) => setUrl(e.target.value)} required />
        </div>
        <div>
          <label className="label">Target keywords (optional, comma-separated)</label>
          <input className="input" placeholder="seo tools, keyword research" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        </div>
        <div className="flex items-end">
          <button className="btn-primary" disabled={loading}>{loading ? "Checking…" : "Check page"}</button>
        </div>
      </form>

      {error && <div className="card mb-6 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {result && (
        <>
          <section className="card mb-6 flex flex-wrap items-center gap-8 p-6">
            <ScoreGauge score={score} size={120} />
            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard label="Status" value={result.page.statusCode} />
              <MetricCard label="Word count" value={result.page.wordCount.toLocaleString()} />
              <MetricCard label="Response" value={`${result.page.responseMs} ms`} />
              <MetricCard label="Issues found" value={result.findings.length} />
              <MetricCard label="Title length" value={result.page.titleLength} hint="chars (20–60)" />
              <MetricCard label="Description length" value={result.page.metaDescLength} hint="chars (70–160)" />
              <MetricCard label="Images w/o alt" value={`${result.page.imagesNoAlt}/${result.page.imagesTotal}`} />
              <MetricCard label="Links" value={`${result.linkStats.internal}/${result.linkStats.external}`} hint="internal / external" />
            </div>
          </section>

          {kwList.length > 0 && (
            <section className="card mb-6 p-5">
              <h3 className="mb-3 font-semibold text-slate-900">Target keyword usage</h3>
              <ul className="space-y-1 text-sm">
                {kwList.map((k) => (
                  <li key={k} className="flex items-center gap-2">
                    <span className={kwInTitle.includes(k) ? "text-green-600" : "text-amber-600"}>
                      {kwInTitle.includes(k) ? "✓" : "!"}
                    </span>
                    <span className="font-medium text-slate-700">{k}</span>
                    <span className="text-slate-400">
                      {kwInTitle.includes(k) ? "found in title" : "not in title — consider adding it"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h3 className="mb-3 font-semibold text-slate-900">Recommendations ({result.findings.length})</h3>
            {result.findings.length === 0 ? (
              <div className="card p-8 text-center text-slate-500">No on-page issues detected. 🎉</div>
            ) : (
              <div className="space-y-3">
                {[...result.findings]
                  .sort((a, b) => ["critical", "high", "medium", "low", "info"].indexOf(a.severity) - ["critical", "high", "medium", "low", "info"].indexOf(b.severity))
                  .map((f, i) => {
                    const guide = FIX_GUIDES[f.ruleId];
                    return (
                      <div key={i} className="card p-4">
                        <div className="flex items-center gap-2">
                          <SeverityBadge severity={f.severity} />
                          <span className="font-medium text-slate-800">{f.title}</span>
                          <span className="badge bg-slate-100 capitalize text-slate-500">{f.category.replace("-", " ")}</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{f.detail}</p>
                        {guide && (
                          <p className="mt-1 text-sm text-slate-700"><span className="font-medium">Fix: </span>{guide.summary}</p>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
