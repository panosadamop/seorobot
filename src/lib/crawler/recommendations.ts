import type { Finding, IssueCategory, Severity } from "./types";

export interface GeneratedRecommendation {
  ruleId: string;
  title: string;
  description: string;
  category: IssueCategory;
  severity: Severity;
  affectedPages: number;
  impact: number;
  confidence: number;
  businessValue: number;
  effort: number;
  priority: number;
  recommendedFix: string;
}

// Per-rule prioritization inputs (spec §21.3) and remediation guidance.
// impact/confidence/businessValue/effort are on a 1–5 scale.
const RULE_META: Record<
  string,
  {
    title: string;
    impact: number;
    confidence: number;
    businessValue: number;
    effort: number;
    fix: string;
  }
> = {
  "missing-title": {
    title: "Add title tags to pages missing them",
    impact: 5, confidence: 5, businessValue: 5, effort: 2,
    fix: "Add a unique, descriptive <title> (20–60 chars) to every page, ideally including the primary keyword near the start.",
  },
  "duplicate-title": {
    title: "Make duplicate title tags unique",
    impact: 4, confidence: 5, businessValue: 4, effort: 3,
    fix: "Give each page a distinct title. Templated pages should interpolate page-specific values.",
  },
  "missing-description": {
    title: "Write meta descriptions",
    impact: 3, confidence: 5, businessValue: 4, effort: 2,
    fix: "Add a 70–160 char meta description that summarizes the page and encourages clicks.",
  },
  "duplicate-description": {
    title: "Make meta descriptions unique",
    impact: 2, confidence: 4, businessValue: 3, effort: 3,
    fix: "Ensure each indexable page has its own meta description.",
  },
  "short-title": { title: "Expand short titles", impact: 2, confidence: 4, businessValue: 3, effort: 2, fix: "Lengthen titles toward 50–60 chars with relevant context." },
  "long-title": { title: "Trim overly long titles", impact: 2, confidence: 4, businessValue: 2, effort: 2, fix: "Keep titles under ~60 chars to avoid truncation in SERPs." },
  "short-description": { title: "Expand short meta descriptions", impact: 1, confidence: 4, businessValue: 2, effort: 2, fix: "Aim for 120–160 chars." },
  "long-description": { title: "Trim long meta descriptions", impact: 1, confidence: 4, businessValue: 2, effort: 2, fix: "Keep descriptions under ~160 chars." },
  "missing-canonical": {
    title: "Add canonical tags",
    impact: 3, confidence: 4, businessValue: 3, effort: 2,
    fix: "Add rel=canonical pointing to the preferred URL to consolidate duplicate signals.",
  },
  "missing-viewport": {
    title: "Add responsive viewport meta",
    impact: 4, confidence: 5, businessValue: 4, effort: 1,
    fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> for mobile usability.',
  },
  "missing-open-graph": {
    title: "Add Open Graph metadata",
    impact: 2, confidence: 4, businessValue: 3, effort: 2,
    fix: "Add og:title, og:description, og:image, og:url for rich social sharing previews.",
  },
  "noindex": {
    title: "Review noindex directives",
    impact: 5, confidence: 3, businessValue: 5, effort: 1,
    fix: "Confirm these pages are intentionally excluded from search. Remove noindex from any that should rank.",
  },
  "missing-h1": {
    title: "Add H1 headings",
    impact: 3, confidence: 4, businessValue: 3, effort: 2,
    fix: "Add a single, descriptive H1 that reflects the page's main topic.",
  },
  "multiple-h1": { title: "Consolidate multiple H1 tags", impact: 1, confidence: 3, businessValue: 2, effort: 2, fix: "Use one H1 per page; demote the rest to H2/H3." },
  "thin-content": {
    title: "Expand thin content",
    impact: 3, confidence: 3, businessValue: 4, effort: 4,
    fix: "Add substantive, useful content or consolidate thin pages into stronger ones.",
  },
  "images-missing-alt": {
    title: "Add alt text to images",
    impact: 2, confidence: 5, businessValue: 3, effort: 2,
    fix: "Add descriptive alt attributes for accessibility and image search.",
  },
  "invalid-jsonld": {
    title: "Fix invalid structured data",
    impact: 3, confidence: 5, businessValue: 3, effort: 2,
    fix: "Correct the JSON-LD so it parses and validates against schema.org.",
  },
  "no-structured-data": {
    title: "Add structured data",
    impact: 3, confidence: 3, businessValue: 4, effort: 3,
    fix: "Add relevant JSON-LD (Article, Product, FAQ, Breadcrumb…) to unlock rich results.",
  },
  "slow-response": {
    title: "Improve server response time",
    impact: 4, confidence: 4, businessValue: 4, effort: 4,
    fix: "Add caching, a CDN, and optimize slow backend queries to reduce TTFB.",
  },
  "broken-link": {
    title: "Fix broken links",
    impact: 4, confidence: 5, businessValue: 4, effort: 3,
    fix: "Update or remove links pointing to error pages; add redirects where content moved.",
  },
  "not-found": {
    title: "Resolve 404 pages",
    impact: 4, confidence: 5, businessValue: 4, effort: 3,
    fix: "Restore content or redirect linked-but-missing URLs to the best alternative.",
  },
  "server-error": {
    title: "Fix server errors (5xx)",
    impact: 5, confidence: 5, businessValue: 5, effort: 3,
    fix: "Investigate and resolve the server errors preventing these pages from loading.",
  },
  "fetch-failed": {
    title: "Resolve unreachable pages",
    impact: 5, confidence: 4, businessValue: 4, effort: 3,
    fix: "Ensure these URLs respond within a reasonable timeout.",
  },
  "missing-robots": { title: "Add a robots.txt", impact: 2, confidence: 4, businessValue: 2, effort: 1, fix: "Add a robots.txt that references your sitemap and controls crawling." },
  "missing-sitemap": {
    title: "Publish an XML sitemap",
    impact: 3, confidence: 5, businessValue: 3, effort: 2,
    fix: "Generate a sitemap.xml listing indexable URLs and reference it from robots.txt.",
  },
  "redirect": { title: "Review redirects", impact: 1, confidence: 3, businessValue: 2, effort: 2, fix: "Ensure redirects are intentional and point directly to final URLs (avoid chains)." },
};

const DEFAULT_META = { impact: 3, confidence: 3, businessValue: 3, effort: 3, fix: "Review and address this issue." };

/** Aggregate raw findings by ruleId into prioritized recommendations. */
export function generateRecommendations(findings: Finding[]): GeneratedRecommendation[] {
  const groups = new Map<string, Finding[]>();
  for (const f of findings) {
    groups.set(f.ruleId, [...(groups.get(f.ruleId) ?? []), f]);
  }

  const recs: GeneratedRecommendation[] = [];
  for (const [ruleId, group] of groups) {
    const first = group[0];
    const meta = RULE_META[ruleId] ?? { title: first.title, ...DEFAULT_META };
    const affectedPages = new Set(group.map((g) => g.pageUrl ?? "site")).size;

    // spec §21.3: Priority = Impact × Confidence × Business Value ÷ Effort
    const priority = Number(
      ((meta.impact * meta.confidence * meta.businessValue) / meta.effort).toFixed(2)
    );

    recs.push({
      ruleId,
      title: ("title" in meta && meta.title) || first.title,
      description: `${affectedPages} ${affectedPages === 1 ? "page is" : "pages are"} affected. ${first.detail}`,
      category: first.category,
      severity: first.severity,
      affectedPages,
      impact: meta.impact,
      confidence: meta.confidence,
      businessValue: meta.businessValue,
      effort: meta.effort,
      priority,
      recommendedFix: meta.fix,
    });
  }

  return recs.sort((a, b) => b.priority - a.priority);
}
