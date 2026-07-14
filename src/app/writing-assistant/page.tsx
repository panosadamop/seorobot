"use client";

import { useMemo, useState } from "react";
import { PageHeader, MetricCard } from "@/components/tools";
import { ScoreGauge } from "@/components/ui";
import { analyzeWriting } from "@/lib/market/sim";

const SAMPLE = `SEO writing is the practice of creating content that ranks well in search engines while genuinely helping readers. Good SEO content starts with a clear target keyword and matching search intent. Write short sentences. Use headings to structure your ideas. Add internal links to related articles, and include images with descriptive alt text. Above all, answer the question the reader actually came for.`;

export default function WritingAssistant() {
  const [text, setText] = useState(SAMPLE);
  const [target, setTarget] = useState("seo writing");
  const analysis = useMemo(() => analyzeWriting(text, target), [text, target]);

  return (
    <div>
      <PageHeader title="SEO Writing Assistant" description="Real-time readability and SEO scoring as you write — with keyword and structure checks." live />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="card p-4">
            <label className="label">Target keyword</label>
            <input className="input mb-4" value={target} onChange={(e) => setTarget(e.target.value)} />
            <label className="label">Your content</label>
            <textarea
              className="input h-80 font-mono text-sm leading-relaxed"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or write your content here…"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="card flex flex-col items-center p-5">
            <ScoreGauge score={analysis.overall} size={120} />
            <div className="mt-2 text-sm text-slate-500">Overall content score</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <MetricCard label="SEO" value={`${analysis.seo}`} />
            <MetricCard label="Readability" value={`${analysis.readability}`} />
            <MetricCard label="Words" value={analysis.wordCount} hint={`${analysis.readingTimeMin} min read`} />
            <MetricCard label="Kw density" value={`${analysis.keywordDensity}%`} hint={`${analysis.keywordCount}×`} />
          </div>

          <div className="card p-5">
            <h3 className="mb-2 font-semibold text-slate-900">Checks</h3>
            <ul className="space-y-2 text-sm">
              {analysis.checks.map((c) => (
                <li key={c.label} className="flex items-start gap-2">
                  <span className={c.ok ? "text-green-600" : "text-amber-600"}>{c.ok ? "✓" : "!"}</span>
                  <span>
                    <span className="text-slate-700">{c.label}</span>
                    <span className="block text-xs text-slate-400">{c.hint}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {analysis.recommendedKeywords.length > 0 && (
            <div className="card p-5">
              <h3 className="mb-2 font-semibold text-slate-900">Related keywords to include</h3>
              <p className="mb-2 text-xs text-amber-600">Simulated suggestions</p>
              <div className="flex flex-wrap gap-2">
                {analysis.recommendedKeywords.map((k) => (
                  <span key={k} className="badge bg-slate-100 text-slate-600">{k}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
