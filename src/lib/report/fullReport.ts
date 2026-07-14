// Full marketing report generator.
//
// Builds a comprehensive, self-contained HTML document from a completed crawl:
//   1. Executive summary
//   2. Technical SEO findings + full solutions (audit + fix guides)
//   3. Keyword & content strategy (grounded in crawled content)
//   4. Digital marketing strategy (channel plan + 90-day roadmap)
//   5. Social media strategy (platforms, pillars, cadence, sample posts, KPIs)
//   6. Measurement & KPIs
//   7. Methodology & data notes
//
// The output is a single HTML string with inline CSS and print styles, so it can
// be opened in a tab, downloaded as .html, or saved as PDF from the browser.

import { FIX_GUIDES } from "../seo/fixGuides";

// --- Input shape (subset of the Prisma crawl include) ------------------------

export interface ReportIssue {
  ruleId: string;
  category: string;
  severity: string;
  title: string;
  detail: string;
  pageUrl: string | null;
}
export interface ReportRecommendation {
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
}
export interface ReportKeyword {
  term: string;
  type: string;
  intent: string;
  volume: number;
  difficulty: number;
  cpc: number;
  opportunity: number;
}
export interface ReportInput {
  website: { name: string; url: string };
  score: number;
  pagesCrawled: number;
  sitemapFound: boolean;
  sitemapUrls: number;
  startedAt: Date | string;
  issues: ReportIssue[];
  recommendations: ReportRecommendation[];
  keywords: ReportKeyword[];
}

// --- Helpers -----------------------------------------------------------------

const SEV_ORDER = ["critical", "high", "medium", "low", "info"];
const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function cleanDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Derive content pillars from the top keyword themes (head words). */
function contentPillars(keywords: ReportKeyword[]): string[] {
  const stop = new Set(["how", "to", "the", "best", "for", "a", "of", "and", "in", "vs", "your", "with", "what", "is"]);
  const counts = new Map<string, number>();
  for (const k of [...keywords].sort((a, b) => b.opportunity - a.opportunity).slice(0, 30)) {
    for (const w of k.term.toLowerCase().split(/\s+/)) {
      if (w.length < 4 || stop.has(w)) continue;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }
  const pillars = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([w]) => w[0].toUpperCase() + w.slice(1));
  return pillars.length ? pillars : ["Product education", "How-to guides", "Industry trends", "Customer stories"];
}

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

// --- Section renderers -------------------------------------------------------

function scoreSvg(score: number): string {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  const color = score >= 80 ? "#16a34a" : score >= 55 ? "#d97706" : "#dc2626";
  return `<svg width="130" height="130" viewBox="0 0 130 130">
    <circle cx="65" cy="65" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="11"/>
    <circle cx="65" cy="65" r="${r}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round"
      stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 65 65)"/>
    <text x="65" y="62" text-anchor="middle" font-size="34" font-weight="700" fill="#0f172a">${score}</text>
    <text x="65" y="84" text-anchor="middle" font-size="12" fill="#94a3b8">/ 100</text>
  </svg>`;
}

function execSummary(input: ReportInput, pillars: string[]): string {
  const bySev: Record<string, number> = {};
  for (const i of input.issues) bySev[i.severity] = (bySev[i.severity] ?? 0) + 1;
  const grade = input.score >= 80 ? "strong" : input.score >= 55 ? "moderate" : "needs attention";
  const top3 = input.recommendations.slice(0, 3);
  const sevChips = SEV_ORDER.filter((s) => bySev[s])
    .map((s) => `<span class="chip sev-${s}">${bySev[s]} ${s}</span>`)
    .join(" ");

  return `<section class="page">
    <h2>1. Executive Summary</h2>
    <div class="summary-grid">
      <div class="gauge">${scoreSvg(input.score)}<div class="muted">Technical health</div></div>
      <div>
        <p><strong>${esc(input.website.name)}</strong> (${esc(cleanDomain(input.website.url))}) was audited across
        <strong>${input.pagesCrawled}</strong> ${input.pagesCrawled === 1 ? "page" : "pages"}. Technical SEO health is
        <strong>${grade}</strong> at <strong>${input.score}/100</strong>.</p>
        <p>We identified <strong>${input.issues.length}</strong> issues and generated
        <strong>${input.recommendations.length}</strong> prioritized recommendations and
        <strong>${input.keywords.length}</strong> keyword opportunities.</p>
        <p class="chips">${sevChips || '<span class="chip sev-info">no issues</span>'}</p>
      </div>
    </div>
    <div class="metrics">
      <div class="metric"><div class="m-val">${input.score}</div><div class="m-lab">Health score</div></div>
      <div class="metric"><div class="m-val">${input.issues.length}</div><div class="m-lab">Issues</div></div>
      <div class="metric"><div class="m-val">${input.recommendations.length}</div><div class="m-lab">Recommendations</div></div>
      <div class="metric"><div class="m-val">${input.keywords.length}</div><div class="m-lab">Keyword ideas</div></div>
      <div class="metric"><div class="m-val">${input.sitemapFound ? "Yes" : "No"}</div><div class="m-lab">Sitemap</div></div>
    </div>
    <h3>Top 3 priorities</h3>
    <ol class="priorities">
      ${top3.map((r) => `<li><strong>${esc(r.title)}</strong> — ${esc(r.recommendedFix)} <span class="pri">priority ${r.priority}</span></li>`).join("") || "<li>No high-priority issues — maintain and monitor.</li>"}
    </ol>
    <p class="muted small">Strategic themes for this site: ${pillars.map((p) => `<strong>${esc(p)}</strong>`).join(", ")}.
    These recur across the site's top keyword opportunities and anchor the content and social plans below.</p>
  </section>`;
}

function technicalSolutions(input: ReportInput): string {
  if (!input.recommendations.length)
    return `<section class="page"><h2>2. Technical SEO Findings &amp; Solutions</h2><p>No issues found — the crawl was clean.</p></section>`;

  const cards = input.recommendations
    .map((r, idx) => {
      const g = FIX_GUIDES[r.ruleId];
      const steps = g ? `<div class="lab">How to fix</div><ol>${g.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "";
      const code = g?.example ? `<pre><code>${esc(g.example.code)}</code></pre>` : "";
      const validate = g ? `<p class="validate"><strong>Validate:</strong> ${esc(g.validation)}</p>` : "";
      const summary = g ? `<p>${esc(g.summary)}</p>` : "";
      return `<div class="finding avoid-break">
        <div class="finding-head">
          <span class="num">${idx + 1}</span>
          <span class="finding-title">${esc(r.title)}</span>
          <span class="chip sev-${r.severity}">${r.severity}</span>
          <span class="chip cat">${esc(r.category.replace("-", " "))}</span>
          <span class="pri">priority ${r.priority}</span>
        </div>
        <p class="muted small">${esc(r.description)}</p>
        ${summary}${steps}${code}${validate}
      </div>`;
    })
    .join("");

  return `<section class="page">
    <h2>2. Technical SEO Findings &amp; Solutions</h2>
    <p class="muted">Ordered by priority = impact × confidence × business value ÷ effort. Each item includes a step-by-step solution and how to verify it.</p>
    ${cards}
  </section>`;
}

function keywordStrategy(input: ReportInput, pillars: string[]): string {
  const targets = [...input.keywords].sort((a, b) => b.opportunity - a.opportunity).slice(0, 15);
  const rows = targets
    .map(
      (k) => `<tr>
        <td>${esc(k.term)}</td>
        <td>${esc(k.type)}</td>
        <td>${esc(k.intent)}</td>
        <td class="r">${k.volume.toLocaleString()}</td>
        <td class="r">${k.difficulty}</td>
        <td class="r">$${k.cpc.toFixed(2)}</td>
        <td class="r"><strong>${k.opportunity}</strong></td>
      </tr>`
    )
    .join("");

  const clusters = pillars
    .map(
      (p) => `<div class="cluster avoid-break">
        <div class="cluster-title">Pillar: ${esc(p)}</div>
        <ul>
          <li>Cornerstone guide: “The complete guide to ${esc(p.toLowerCase())}”</li>
          <li>Supporting: “${esc(p)} best practices”, “${esc(p)} examples”, “${esc(p)} vs alternatives”, “How to get started with ${esc(p.toLowerCase())}”</li>
          <li>Internally link all supporting posts to the cornerstone; link the cornerstone from your main navigation.</li>
        </ul>
      </div>`
    )
    .join("");

  return `<section class="page">
    <h2>3. Keyword &amp; Content Strategy</h2>
    <p class="muted">Target keywords are extracted from your site's own content and ranked by opportunity (estimated reward ÷ difficulty). Volume/difficulty/CPC are estimates.</p>
    <h3>Priority target keywords</h3>
    <table>
      <thead><tr><th>Keyword</th><th>Type</th><th>Intent</th><th class="r">Volume/mo</th><th class="r">KD</th><th class="r">CPC</th><th class="r">Opportunity</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7">No keywords available for this crawl.</td></tr>'}</tbody>
    </table>
    <h3>Topic clusters (pillar + supporting content)</h3>
    ${clusters}
  </section>`;
}

function digitalStrategy(input: ReportInput, pillars: string[]): string {
  const quickWins = input.recommendations.filter((r) => r.effort <= 2 && r.priority >= 15).slice(0, 5);
  const channels = [
    {
      name: "Organic Search (SEO)",
      objective: "Grow qualified organic traffic by fixing technical debt and matching search intent.",
      actions: ["Resolve the technical issues in section 2 (quick wins first).", "Publish the topic clusters in section 3.", "Optimize titles/meta on top pages.", "Build internal links from strong pages to targets."],
      kpis: "Organic sessions, keyword rankings, indexed pages, health score",
    },
    {
      name: "Content Marketing",
      objective: `Establish authority around ${pillars.slice(0, 3).map((p) => p.toLowerCase()).join(", ")}.`,
      actions: ["Ship 1 cornerstone + 3–4 supporting posts per pillar per quarter.", "Refresh underperforming pages quarterly.", "Add FAQ and structured data to key pages.", "Repurpose each article into social + email."],
      kpis: "Published pieces, avg. time on page, assisted conversions, backlinks earned",
    },
    {
      name: "Social Media",
      objective: "Distribute content, build community, and drive referral traffic (see section 5).",
      actions: ["Set a per-platform cadence.", "Turn each pillar into a content series.", "Engage daily; reply within a few hours.", "Tag all links with UTM parameters."],
      kpis: "Follower growth, engagement rate, social referral traffic, assisted conversions",
    },
    {
      name: "Email Marketing",
      objective: "Convert and retain the audience content brings in.",
      actions: ["Add content upgrades/lead magnets to top pages.", "Send a monthly newsletter featuring new content.", "Set up a welcome + nurture automation.", "Segment by interest and behavior."],
      kpis: "List growth, open/click rate, email-assisted revenue",
    },
    {
      name: "Paid Amplification",
      objective: "Accelerate reach for proven content and high-intent keywords.",
      actions: ["Boost best-performing organic/social posts.", "Run search ads on high-intent, high-CPC terms while SEO matures.", "Retarget engaged visitors.", "Reinvest based on ROAS."],
      kpis: "CPC, CPA, ROAS, conversion rate",
    },
    {
      name: "Conversion Optimization",
      objective: "Turn more of the incoming traffic into leads/customers.",
      actions: ["Add clear CTAs to top landing pages.", "Simplify forms and checkout.", "Add trust signals (reviews, badges).", "Improve mobile usability and page speed."],
      kpis: "Conversion rate, bounce rate, form completions, revenue per visit",
    },
  ];

  const channelHtml = channels
    .map(
      (c) => `<div class="channel avoid-break">
        <h4>${esc(c.name)}</h4>
        <p class="muted small">${esc(c.objective)}</p>
        <ul>${c.actions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
        <p class="kpi"><strong>KPIs:</strong> ${esc(c.kpis)}</p>
      </div>`
    )
    .join("");

  const roadmap = [
    {
      phase: "Phase 1 · Days 1–30 — Foundation & quick wins",
      items: [
        ...quickWins.map((r) => `Fix: ${r.title}`),
        "Resolve all critical/high technical issues.",
        "Set up analytics, Search Console, and rank tracking.",
        "Claim/optimize social profiles and connect them.",
      ],
    },
    {
      phase: "Phase 2 · Days 31–60 — Content & authority",
      items: [
        `Publish cornerstone content for: ${pillars.slice(0, 2).join(", ")}.`,
        "Optimize titles/meta on top pages.",
        "Launch the social posting cadence (section 5).",
        "Begin outreach/link building to earned-media targets.",
      ],
    },
    {
      phase: "Phase 3 · Days 61–90 — Scale & optimize",
      items: [
        "Expand supporting content across all pillars.",
        "Amplify best content with paid social/search.",
        "Run CRO experiments on top landing pages.",
        "Review KPIs, double down on what works, re-crawl to confirm fixes.",
      ],
    },
  ];
  const roadmapHtml = roadmap
    .map(
      (p) => `<div class="phase avoid-break"><div class="phase-title">${esc(p.phase)}</div><ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`
    )
    .join("");

  return `<section class="page">
    <h2>4. Digital Marketing Strategy</h2>
    <p class="muted">An integrated plan across every channel, anchored to the audit findings and keyword opportunities above.</p>
    <div class="channels">${channelHtml}</div>
    <h3>90-day roadmap</h3>
    ${roadmapHtml}
  </section>`;
}

function socialStrategy(input: ReportInput, pillars: string[]): string {
  const brand = input.website.name;
  const platforms = [
    { name: "LinkedIn", best: "B2B, thought leadership, recruiting", cadence: "3–5 / week", formats: "Articles, document carousels, text posts", goal: "Authority & leads" },
    { name: "Instagram", best: "B2C, visual brands, lifestyle", cadence: "4–7 / week", formats: "Reels, carousels, Stories", goal: "Brand & engagement" },
    { name: "X (Twitter)", best: "News, tech, real-time community", cadence: "1–2 / day", formats: "Threads, links, replies", goal: "Distribution & community" },
    { name: "Facebook", best: "Broad/local audiences, community", cadence: "3–5 / week", formats: "Link posts, video, events", goal: "Reach & community" },
    { name: "YouTube", best: "How-to, demos, evergreen search", cadence: "1–2 / week", formats: "Tutorials, explainers, Shorts", goal: "Search & retention" },
    { name: "TikTok", best: "Younger audiences, trends", cadence: "3–7 / week", formats: "Short-form video", goal: "Reach & discovery" },
    { name: "Pinterest", best: "Visual, DIY, retail, recipes", cadence: "3–5 / week", formats: "Pins linking to content", goal: "Referral traffic" },
  ];
  const platRows = platforms
    .map((p) => `<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.best)}</td><td>${esc(p.cadence)}</td><td>${esc(p.formats)}</td><td>${esc(p.goal)}</td></tr>`)
    .join("");

  // Sample posts templated from the site's own content pillars.
  const samplePosts = pillars.slice(0, 4).flatMap((p) => {
    const low = p.toLowerCase();
    return [
      `💡 Tip: 3 quick ways to improve your ${low} today. Which one will you try first? 👇 #${p.replace(/\s+/g, "")}`,
      `📊 New on the blog: “The complete guide to ${low}.” Everything we’ve learned, in one place → [link] #${p.replace(/\s+/g, "")}`,
      `🎥 We broke down ${low} into a 60-second explainer. Save this for later! #${p.replace(/\s+/g, "")}`,
    ];
  });
  const postHtml = samplePosts.map((s) => `<li>${esc(s)}</li>`).join("");

  const pillarMap = pillars
    .map((p) => `<li><strong>${esc(p)}</strong> — educational posts, tips, myth-busting, and customer examples around ${esc(p.toLowerCase())}.</li>`)
    .join("");

  return `<section class="page">
    <h2>5. Social Media Strategy</h2>
    <p class="muted">Social distributes the content from sections 3–4, builds community, and feeds referral traffic and assisted conversions back to the site.</p>

    <h3>Platform recommendations</h3>
    <p class="muted small">Choose 2–4 platforms where your audience actually spends time — quality and consistency beat being everywhere. B2B: prioritize LinkedIn, X, YouTube. B2C: prioritize Instagram, TikTok, Facebook, Pinterest.</p>
    <table>
      <thead><tr><th>Platform</th><th>Best for</th><th>Cadence</th><th>Formats</th><th>Primary goal</th></tr></thead>
      <tbody>${platRows}</tbody>
    </table>

    <h3>Content pillars for social</h3>
    <p class="muted small">Derived from ${esc(brand)}'s strongest topics. Rotate across them using a simple mix (e.g. 40% educational, 30% engagement, 20% promotional, 10% community).</p>
    <ul>${pillarMap}</ul>

    <h3>Sample posts</h3>
    <p class="muted small">Starter ideas generated from your content pillars — edit for brand voice before publishing.</p>
    <ul class="posts">${postHtml}</ul>

    <h3>Publishing & tracking</h3>
    <ul>
      <li>Batch-create weekly; schedule with a calendar; leave room for reactive/real-time posts.</li>
      <li>Tag every outbound link with UTM parameters so social traffic shows up in analytics and attribution.</li>
      <li>Engage daily — reply to comments and DMs, and join relevant conversations.</li>
      <li>Repurpose: 1 blog post → carousel + short video + thread + newsletter blurb.</li>
    </ul>

    <h3>Social KPIs</h3>
    <p class="kpi"><strong>Track:</strong> follower growth, engagement rate, reach/impressions, share of voice, social referral sessions, and assisted conversions. Review monthly against the 90-day roadmap.</p>
  </section>`;
}

function methodology(input: ReportInput): string {
  return `<section class="page">
    <h2>6. Methodology &amp; Data Notes</h2>
    <ul>
      <li><strong>Technical audit &amp; keywords</strong> — based on a live crawl of ${input.pagesCrawled} page(s). Issues and solutions reflect real page data.</li>
      <li><strong>Keyword volume, difficulty, and CPC</strong> — estimates. Connect a search-data provider for live figures.</li>
      <li><strong>Strategy &amp; social plans</strong> — best-practice frameworks tailored to the site's own content themes. They improve marketing outcomes but do not guarantee specific rankings or revenue.</li>
      <li>Priority = Impact × Confidence × Business Value ÷ Effort.</li>
    </ul>
    <p class="muted small">Generated by SeoRobot on ${esc(new Date(input.startedAt).toLocaleDateString())}.</p>
  </section>`;
}

const STYLES = `
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; background: #f8fafc; line-height: 1.55; }
  .doc { max-width: 900px; margin: 0 auto; padding: 32px; }
  .cover { background: linear-gradient(135deg,#1f57e6,#2f6bff); color: #fff; border-radius: 16px; padding: 40px; margin-bottom: 28px; }
  .cover h1 { margin: 0 0 6px; font-size: 30px; }
  .cover .sub { opacity: .9; font-size: 15px; }
  .cover .date { margin-top: 18px; font-size: 13px; opacity: .85; }
  .toc { background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:18px 24px; margin-bottom:24px; }
  .toc ol { margin: 6px 0 0; padding-left: 20px; }
  .toc a { color:#1f57e6; text-decoration:none; }
  section.page { background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:28px; margin-bottom:22px; }
  h2 { font-size: 21px; margin: 0 0 14px; padding-bottom: 8px; border-bottom: 2px solid #eef2f7; }
  h3 { font-size: 16px; margin: 22px 0 10px; }
  h4 { font-size: 14px; margin: 0 0 4px; }
  p { margin: 8px 0; }
  .muted { color:#64748b; }
  .small { font-size: 12.5px; }
  .summary-grid { display:flex; gap:28px; align-items:center; margin-bottom: 18px; }
  .gauge { text-align:center; }
  .metrics { display:flex; flex-wrap:wrap; gap:10px; margin: 12px 0; }
  .metric { flex:1; min-width:110px; border:1px solid #e2e8f0; border-radius:10px; padding:12px; text-align:center; }
  .m-val { font-size:24px; font-weight:700; }
  .m-lab { font-size:11px; text-transform:uppercase; letter-spacing:.04em; color:#94a3b8; }
  .chips { margin-top: 8px; }
  .chip { display:inline-block; padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; margin-right:4px; }
  .chip.cat { background:#f1f5f9; color:#64748b; text-transform:capitalize; }
  .sev-critical { background:#fee2e2; color:#b91c1c; }
  .sev-high { background:#ffedd5; color:#c2410c; }
  .sev-medium { background:#fef3c7; color:#b45309; }
  .sev-low { background:#e0f2fe; color:#0369a1; }
  .sev-info { background:#f1f5f9; color:#475569; }
  .pri { font-size:11px; color:#1f57e6; font-weight:700; }
  .priorities li { margin: 6px 0; }
  .finding { border:1px solid #eef2f7; border-radius:10px; padding:16px; margin:12px 0; }
  .finding-head { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px; }
  .finding-title { font-weight:600; }
  .num { background:#2f6bff; color:#fff; width:22px; height:22px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; }
  .lab { font-size:11px; text-transform:uppercase; letter-spacing:.04em; color:#94a3b8; margin-top:10px; }
  ol, ul { margin:6px 0; padding-left:22px; }
  li { margin: 3px 0; }
  pre { background:#0f172a; color:#e2e8f0; padding:12px; border-radius:8px; overflow-x:auto; font-size:12px; margin:8px 0; }
  .validate { font-size:12.5px; color:#334155; }
  table { width:100%; border-collapse:collapse; margin:10px 0; font-size:13px; }
  th, td { text-align:left; padding:8px 10px; border-bottom:1px solid #eef2f7; }
  th { font-size:11px; text-transform:uppercase; letter-spacing:.03em; color:#94a3b8; }
  td.r, th.r { text-align:right; }
  .cluster, .channel, .phase { border:1px solid #eef2f7; border-radius:10px; padding:14px; margin:10px 0; }
  .cluster-title, .phase-title { font-weight:700; margin-bottom:4px; }
  .channels { }
  .kpi { font-size:12.5px; color:#334155; }
  .posts li { background:#f8fafc; border:1px solid #eef2f7; border-radius:8px; padding:8px 10px; margin:6px 0; list-style:none; }
  .posts { padding-left:0; }
  .footer { text-align:center; color:#94a3b8; font-size:12px; padding:16px 0 40px; }
  @media print {
    body { background:#fff; }
    .doc { max-width:none; padding:0; }
    section.page, .toc, .cover { border:none; box-shadow:none; }
    section.page { page-break-inside:auto; }
    .avoid-break { page-break-inside:avoid; }
    h2 { page-break-after:avoid; }
    .no-print { display:none !important; }
  }
`;

/** Build the complete standalone HTML report. */
export function renderReportHTML(input: ReportInput): string {
  const pillars = contentPillars(input.keywords);
  const domain = cleanDomain(input.website.url);
  const date = new Date(input.startedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>SEO &amp; Digital Marketing Report — ${esc(input.website.name)}</title>
<style>${STYLES}</style>
</head>
<body>
<div class="doc">
  <div class="cover">
    <h1>SEO &amp; Digital Marketing Report</h1>
    <div class="sub">${esc(input.website.name)} · ${esc(domain)}</div>
    <div class="date">Prepared ${esc(date)} · Health score ${input.score}/100 · ${input.pagesCrawled} pages audited</div>
  </div>

  <div class="toc no-print">
    <strong>Contents</strong>
    <ol>
      <li><a href="#s1">Executive Summary</a></li>
      <li><a href="#s2">Technical SEO Findings &amp; Solutions</a></li>
      <li><a href="#s3">Keyword &amp; Content Strategy</a></li>
      <li><a href="#s4">Digital Marketing Strategy</a></li>
      <li><a href="#s5">Social Media Strategy</a></li>
      <li><a href="#s6">Methodology &amp; Data Notes</a></li>
    </ol>
    <button class="no-print" onclick="window.print()" style="margin-top:10px;padding:8px 16px;border:0;background:#2f6bff;color:#fff;border-radius:8px;font-weight:600;cursor:pointer;">Print / Save as PDF</button>
  </div>

  <div id="s1">${execSummary(input, pillars)}</div>
  <div id="s2">${technicalSolutions(input)}</div>
  <div id="s3">${keywordStrategy(input, pillars)}</div>
  <div id="s4">${digitalStrategy(input, pillars)}</div>
  <div id="s5">${socialStrategy(input, pillars)}</div>
  <div id="s6">${methodology(input)}</div>

  <div class="footer">Generated by SeoRobot — SEO &amp; Digital Marketing Suite</div>
</div>
</body>
</html>`;
}
