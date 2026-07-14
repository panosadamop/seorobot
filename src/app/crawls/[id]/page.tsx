"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ScoreGauge, SeverityBadge, Stat } from "@/components/ui";
import { FIX_GUIDES } from "@/lib/seo/fixGuides";

interface Issue {
  id: string;
  ruleId: string;
  category: string;
  severity: string;
  title: string;
  detail: string;
  pageUrl: string | null;
}
interface Recommendation {
  id: string;
  ruleId: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  affectedPages: number;
  impact: number;
  confidence: number;
  businessValue: number;
  effort: number;
  priority: number;
  recommendedFix: string;
  status: string;
}
interface Page {
  id: string;
  url: string;
  statusCode: number;
  depth: number;
  responseMs: number;
  title: string | null;
  titleLength: number;
  metaDescLength: number;
  h1Count: number;
  wordCount: number;
  imagesNoAlt: number;
  hasStructuredData: boolean;
}
interface Keyword {
  id: string;
  term: string;
  type: string;
  intent: string;
  volume: number;
  difficulty: number;
  cpc: number;
  competition: string;
  opportunity: number;
  sourceUrl: string | null;
}
interface CrawlData {
  crawl: {
    id: string;
    score: number;
    pagesCrawled: number;
    sitemapFound: boolean;
    sitemapUrls: number;
    robotsTxt: string | null;
    startedAt: string;
    finishedAt: string | null;
    website: { id: string; name: string; url: string };
    issues: Issue[];
    recommendations: Recommendation[];
    pages: Page[];
    keywords: Keyword[];
  };
  summary: { bySeverity: Record<string, number>; byCategory: Record<string, number> };
}

const TABS = ["Action Plan", "Overview", "Recommendations", "Keywords", "Issues", "Pages"] as const;
type Tab = (typeof TABS)[number];

const SEVERITY_ORDER = ["critical", "high", "medium", "low", "info"];

export default function CrawlPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<CrawlData | null>(null);
  const [tab, setTab] = useState<Tab>("Action Plan");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch(`/api/crawls/${params.id}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function setRecStatus(id: string, status: string) {
    await fetch(`/api/recommendations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!data) return <p className="text-sm text-slate-500">Crawl not found.</p>;

  const { crawl, summary } = data;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/site-audit" className="hover:text-brand-600">Site Audit</Link>
        <span>/</span>
        <Link href={`/websites/${crawl.website.id}`} className="hover:text-brand-600">
          {crawl.website.name}
        </Link>
        <span>/</span>
        <span className="text-slate-600">Audit</span>
      </div>

      {/* Header summary */}
      <section className="card flex flex-wrap items-center gap-8 p-6">
        <ScoreGauge score={crawl.score} size={140} />
        <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Pages crawled" value={crawl.pagesCrawled} />
          <Stat label="Total issues" value={crawl.issues.length} />
          <Stat
            label="Sitemap"
            value={crawl.sitemapFound ? "Found" : "Missing"}
            hint={crawl.sitemapFound ? `${crawl.sitemapUrls} URLs` : undefined}
          />
          <Stat label="robots.txt" value={crawl.robotsTxt ? "Found" : "Missing"} />
        </div>
        <div className="flex flex-col gap-2">
          <a className="btn-primary" href={`/api/crawls/${crawl.id}/report/full`} target="_blank" rel="noreferrer">
            📄 Full report
          </a>
          <a className="btn-ghost" href={`/api/crawls/${crawl.id}/report/full?download=1`}>
            Download report (HTML)
          </a>
          <div className="flex gap-2">
            <a className="btn-ghost flex-1" href={`/api/crawls/${crawl.id}/report?format=csv`}>CSV</a>
            <a className="btn-ghost flex-1" href={`/api/crawls/${crawl.id}/report?format=json`}>JSON</a>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition ${
              tab === t
                ? "border-b-2 border-brand-500 text-brand-600"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t}
            {t === "Recommendations" && ` (${crawl.recommendations.length})`}
            {t === "Keywords" && ` (${crawl.keywords.length})`}
            {t === "Issues" && ` (${crawl.issues.length})`}
            {t === "Pages" && ` (${crawl.pages.length})`}
          </button>
        ))}
      </div>

      {tab === "Action Plan" && (
        <ActionPlan recs={crawl.recommendations} keywords={crawl.keywords} score={crawl.score} />
      )}
      {tab === "Overview" && <Overview summary={summary} />}
      {tab === "Recommendations" && (
        <Recommendations recs={crawl.recommendations} onStatus={setRecStatus} />
      )}
      {tab === "Keywords" && <Keywords keywords={crawl.keywords} />}
      {tab === "Issues" && <Issues issues={crawl.issues} />}
      {tab === "Pages" && <Pages pages={crawl.pages} origin={crawl.website.url} />}
    </div>
  );
}

function Overview({ summary }: { summary: CrawlData["summary"] }) {
  const maxCat = Math.max(1, ...Object.values(summary.byCategory));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-6">
        <h3 className="mb-4 font-semibold text-slate-900">Issues by severity</h3>
        <div className="space-y-2">
          {SEVERITY_ORDER.map((s) => (
            <div key={s} className="flex items-center gap-3">
              <div className="w-16"><SeverityBadge severity={s} /></div>
              <div className="h-2 flex-1 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-brand-400"
                  style={{
                    width: `${((summary.bySeverity[s] ?? 0) / Math.max(1, Math.max(...Object.values(summary.bySeverity), 1))) * 100}%`,
                  }}
                />
              </div>
              <div className="w-8 text-right text-sm text-slate-600">{summary.bySeverity[s] ?? 0}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card p-6">
        <h3 className="mb-4 font-semibold text-slate-900">Issues by category</h3>
        <div className="space-y-2">
          {Object.entries(summary.byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, count]) => (
              <div key={cat} className="flex items-center gap-3">
                <div className="w-32 text-sm capitalize text-slate-600">{cat.replace("-", " ")}</div>
                <div className="h-2 flex-1 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-brand-400" style={{ width: `${(count / maxCat) * 100}%` }} />
                </div>
                <div className="w-8 text-right text-sm text-slate-600">{count}</div>
              </div>
            ))}
          {Object.keys(summary.byCategory).length === 0 && (
            <p className="text-sm text-slate-400">No issues found. 🎉</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Recommendations({
  recs,
  onStatus,
}: {
  recs: Recommendation[];
  onStatus: (id: string, status: string) => void;
}) {
  if (recs.length === 0)
    return <div className="card p-8 text-center text-slate-500">No recommendations — clean audit!</div>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">
        Sorted by priority = impact × confidence × business value ÷ effort. Expand any item for a
        full step-by-step solution.
      </p>
      {recs.map((r) => (
        <RecommendationCard key={r.id} r={r} onStatus={onStatus} />
      ))}
    </div>
  );
}

function RecommendationCard({
  r,
  onStatus,
}: {
  r: Recommendation;
  onStatus: (id: string, status: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const guide = FIX_GUIDES[r.ruleId] ?? null;
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">{r.title}</span>
            <SeverityBadge severity={r.severity} />
            <span className="badge bg-slate-100 capitalize text-slate-500">
              {r.category.replace("-", " ")}
            </span>
            {r.status !== "open" && (
              <span className="badge bg-brand-50 text-brand-600">{r.status.replace("_", " ")}</span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">{r.description}</p>
          <p className="mt-2 text-sm text-slate-700">
            <span className="font-medium">Fix: </span>
            {r.recommendedFix}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>Impact {r.impact}</span>
            <span>Confidence {r.confidence}</span>
            <span>Business value {r.businessValue}</span>
            <span>Effort {r.effort}</span>
            <span>Affected pages {r.affectedPages}</span>
          </div>
          {guide && (
            <button
              onClick={() => setOpen((o) => !o)}
              className="mt-3 text-sm font-medium text-brand-600 hover:underline"
            >
              {open ? "▾ Hide full solution" : "▸ Show full solution"}
            </button>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-slate-400">Priority</div>
            <div className="text-2xl font-bold text-brand-600">{r.priority}</div>
          </div>
          <select
            className="input py-1 text-xs"
            value={r.status}
            onChange={(e) => onStatus(r.id, e.target.value)}
            aria-label="Recommendation status"
          >
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
      </div>

      {open && guide && (
        <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
          <p className="text-sm text-slate-700">{guide.summary}</p>
          <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            How to fix
          </div>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-slate-700">
            {guide.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          {guide.example && (
            <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-slate-100">
              <code>{guide.example.code}</code>
            </pre>
          )}
          <div className="mt-3 text-sm text-slate-600">
            <span className="font-medium text-slate-700">Validate: </span>
            {guide.validation}
          </div>
          {guide.learnMore && (
            <a
              href={guide.learnMore}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-xs text-brand-600 hover:underline"
            >
              Reference documentation →
            </a>
          )}
        </div>
      )}
    </div>
  );
}

const INTENT_STYLES: Record<string, string> = {
  informational: "bg-sky-100 text-sky-700",
  commercial: "bg-violet-100 text-violet-700",
  transactional: "bg-emerald-100 text-emerald-700",
  navigational: "bg-slate-100 text-slate-600",
};
const COMPETITION_STYLES: Record<string, string> = {
  low: "text-green-600",
  medium: "text-amber-600",
  high: "text-red-600",
};

function Keywords({ keywords }: { keywords: Keyword[] }) {
  const [type, setType] = useState("all");
  const types = ["all", "seed", "long-tail", "question"];
  const shown = type === "all" ? keywords : keywords.filter((k) => k.type === type);

  if (keywords.length === 0)
    return (
      <div className="card p-8 text-center text-slate-500">
        No keywords proposed — the crawled pages had little extractable text.
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        Keywords are extracted from your crawled content. Volume, difficulty, and CPC are{" "}
        <strong>estimates</strong> for planning — connect a search-data provider for live figures.
        Sorted by <strong>opportunity</strong> (estimated reward ÷ difficulty).
      </div>

      <div className="flex flex-wrap gap-2">
        {types.map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`badge border ${type === t ? "border-brand-400 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-500"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">Keyword</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Intent</th>
              <th className="px-4 py-3 text-right">Volume/mo</th>
              <th className="px-4 py-3 text-right">Difficulty</th>
              <th className="px-4 py-3 text-right">CPC</th>
              <th className="px-4 py-3">Competition</th>
              <th className="px-4 py-3 text-right">Opportunity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((k) => (
              <tr key={k.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{k.term}</td>
                <td className="px-4 py-3 text-slate-500">{k.type}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${INTENT_STYLES[k.intent] ?? "bg-slate-100 text-slate-600"}`}>
                    {k.intent}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{k.volume.toLocaleString()}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-12 rounded-full bg-slate-100">
                      <span
                        className="block h-1.5 rounded-full bg-brand-400"
                        style={{ width: `${k.difficulty}%` }}
                      />
                    </span>
                    {k.difficulty}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">${k.cpc.toFixed(2)}</td>
                <td className={`px-4 py-3 capitalize ${COMPETITION_STYLES[k.competition]}`}>
                  {k.competition}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-brand-600">
                  {k.opportunity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlanSection({
  step,
  title,
  subtitle,
  children,
}: {
  step: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
          {step}
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

function RecRow({ r }: { r: Recommendation }) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 p-3">
      <div>
        <div className="flex items-center gap-2">
          <SeverityBadge severity={r.severity} />
          <span className="text-sm font-medium text-slate-800">{r.title}</span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">{r.recommendedFix}</p>
      </div>
      <div className="shrink-0 text-right">
        <div className="text-xs text-slate-400">priority</div>
        <div className="font-bold text-brand-600">{r.priority}</div>
      </div>
    </li>
  );
}

function ActionPlan({
  recs,
  keywords,
  score,
}: {
  recs: Recommendation[];
  keywords: Keyword[];
  score: number;
}) {
  // Build a high-ranking roadmap from the audit + keyword data.
  const plan = useMemo(() => {
    const open = recs.filter((r) => r.status !== "done" && r.status !== "dismissed");
    const quickWins = open
      .filter((r) => r.effort <= 2 && r.priority >= 15)
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 6);
    const quickIds = new Set(quickWins.map((r) => r.id));

    const technical = open
      .filter(
        (r) =>
          !quickIds.has(r.id) &&
          ["crawlability", "indexability", "performance", "structured-data"].includes(r.category)
      )
      .sort((a, b) => b.priority - a.priority);
    const content = open
      .filter((r) => !quickIds.has(r.id) && ["content", "metadata"].includes(r.category))
      .sort((a, b) => b.priority - a.priority);

    const targetKeywords = [...keywords].sort((a, b) => b.opportunity - a.opportunity).slice(0, 8);
    return { quickWins, technical, content, targetKeywords };
  }, [recs, keywords]);

  const grade = score >= 80 ? "strong" : score >= 55 ? "moderate" : "weak";

  return (
    <div className="space-y-5">
      <div className="card bg-gradient-to-br from-brand-50 to-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Your roadmap to higher rankings</h2>
        <p className="mt-1 text-sm text-slate-600">
          Current technical health is <strong>{grade}</strong> ({score}/100). Work these steps in
          order: fix the foundation, then strengthen content around the highest-opportunity
          keywords. These are evidence-based best practices — they improve ranking potential but do
          not guarantee positions.
        </p>
      </div>

      <PlanSection
        step={1}
        title="Quick wins — do these this week"
        subtitle="High impact, low effort. The fastest ranking-potential gains."
      >
        {plan.quickWins.length ? (
          <ul className="space-y-2">
            {plan.quickWins.map((r) => (
              <RecRow key={r.id} r={r} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">No low-effort high-impact items outstanding. 🎉</p>
        )}
      </PlanSection>

      <PlanSection
        step={2}
        title="Fix the technical foundation"
        subtitle="Crawlability, indexability, structured data and speed — so search engines can find, understand, and trust your pages."
      >
        {plan.technical.length ? (
          <ul className="space-y-2">
            {plan.technical.slice(0, 8).map((r) => (
              <RecRow key={r.id} r={r} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">Technical foundation looks solid.</p>
        )}
      </PlanSection>

      <PlanSection
        step={3}
        title="Strengthen on-page content & metadata"
        subtitle="Titles, descriptions, headings, and depth — how well each page matches what people search for."
      >
        {plan.content.length ? (
          <ul className="space-y-2">
            {plan.content.slice(0, 8).map((r) => (
              <RecRow key={r.id} r={r} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">On-page content is in good shape.</p>
        )}
      </PlanSection>

      <PlanSection
        step={4}
        title="Target these keywords"
        subtitle="Highest-opportunity terms from your own content. Build or optimize a dedicated page for each, matching its search intent."
      >
        {plan.targetKeywords.length ? (
          <div className="flex flex-wrap gap-2">
            {plan.targetKeywords.map((k) => (
              <span
                key={k.id}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                title={`~${k.volume.toLocaleString()}/mo · difficulty ${k.difficulty} · ${k.intent}`}
              >
                <span className="font-medium text-slate-800">{k.term}</span>
                <span className={`badge ${INTENT_STYLES[k.intent]}`}>{k.intent}</span>
                <span className="text-xs text-slate-400">~{k.volume.toLocaleString()}/mo</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No keyword suggestions available.</p>
        )}
      </PlanSection>

      <PlanSection
        step={5}
        title="Measure & iterate"
        subtitle="Ranking is continuous. Track the outcome of every change."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Mark recommendations <strong>Done</strong> as you ship them, then re-crawl to confirm the fix.</li>
          <li>Compare the health score and issue count across crawls to prove impact.</li>
          <li>Publish a page per target keyword, then watch it move on subsequent crawls.</li>
          <li>Re-run the audit on a schedule to catch regressions early.</li>
        </ul>
      </PlanSection>
    </div>
  );
}

function Issues({ issues }: { issues: Issue[] }) {
  const [filter, setFilter] = useState<string>("all");
  const sorted = [...issues].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
  );
  const shown = filter === "all" ? sorted : sorted.filter((i) => i.severity === filter);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {["all", ...SEVERITY_ORDER].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`badge border ${filter === s ? "border-brand-400 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-500"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="card divide-y divide-slate-100">
        {shown.map((i) => (
          <div key={i.id} className="flex items-start gap-4 p-4">
            <SeverityBadge severity={i.severity} />
            <div className="flex-1">
              <div className="font-medium text-slate-800">{i.title}</div>
              <div className="text-sm text-slate-500">{i.detail}</div>
              {i.pageUrl && (
                <a href={i.pageUrl} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline">
                  {i.pageUrl}
                </a>
              )}
            </div>
            <span className="badge bg-slate-100 capitalize text-slate-500">{i.category.replace("-", " ")}</span>
          </div>
        ))}
        {shown.length === 0 && <div className="p-8 text-center text-slate-400">No issues in this category.</div>}
      </div>
    </div>
  );
}

function Pages({ pages }: { pages: Page[]; origin: string }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-3">URL</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Title len</th>
            <th className="px-4 py-3">Desc len</th>
            <th className="px-4 py-3">H1</th>
            <th className="px-4 py-3">Words</th>
            <th className="px-4 py-3">No-alt img</th>
            <th className="px-4 py-3">Resp ms</th>
            <th className="px-4 py-3">Schema</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pages.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="max-w-xs truncate px-4 py-3">
                <a href={p.url} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                  {p.url}
                </a>
              </td>
              <td className="px-4 py-3">
                <span className={p.statusCode >= 400 || p.statusCode === 0 ? "text-red-600" : p.statusCode >= 300 ? "text-amber-600" : "text-green-600"}>
                  {p.statusCode || "ERR"}
                </span>
              </td>
              <td className={`px-4 py-3 ${p.titleLength === 0 ? "text-red-600" : ""}`}>{p.titleLength}</td>
              <td className={`px-4 py-3 ${p.metaDescLength === 0 ? "text-red-600" : ""}`}>{p.metaDescLength}</td>
              <td className={`px-4 py-3 ${p.h1Count !== 1 ? "text-amber-600" : ""}`}>{p.h1Count}</td>
              <td className="px-4 py-3">{p.wordCount}</td>
              <td className={`px-4 py-3 ${p.imagesNoAlt > 0 ? "text-amber-600" : ""}`}>{p.imagesNoAlt}</td>
              <td className="px-4 py-3">{p.responseMs}</td>
              <td className="px-4 py-3">{p.hasStructuredData ? "✓" : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
