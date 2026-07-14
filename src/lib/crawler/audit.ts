import type { CrawlContext, Finding, PageData } from "./types";

// Recommended metadata length bounds (widely used SEO heuristics).
const TITLE_MIN = 20;
const TITLE_MAX = 60;
const DESC_MIN = 70;
const DESC_MAX = 160;
const THIN_CONTENT_WORDS = 250;
const SLOW_RESPONSE_MS = 1200;

/**
 * Run per-page audit rules (spec §8.1–8.6). Returns a flat list of findings.
 * Site-wide rules (duplicate titles, orphan pages, robots/sitemap) are handled
 * in auditSite().
 */
export function auditPage(page: PageData): Finding[] {
  const findings: Finding[] = [];
  const at = page.url;
  const push = (
    ruleId: string,
    category: Finding["category"],
    severity: Finding["severity"],
    title: string,
    detail: string
  ) => findings.push({ ruleId, category, severity, title, detail, pageUrl: at });

  // Non-HTML or error pages: only report the status problem.
  if (page.statusCode === 0) {
    push("fetch-failed", "crawlability", "critical", "Page could not be fetched", "The request failed or timed out.");
    return findings;
  }
  if (page.statusCode >= 500) {
    push("server-error", "crawlability", "critical", `Server error (${page.statusCode})`, "The server returned a 5xx status.");
    return findings;
  }
  if (page.statusCode === 404 || page.statusCode === 410) {
    push("not-found", "crawlability", "high", `Page returns ${page.statusCode}`, "This URL is linked but does not exist.");
    return findings;
  }
  if (page.statusCode >= 300 && page.statusCode < 400) {
    push(
      "redirect",
      "indexability",
      "low",
      `Redirect (${page.statusCode})`,
      `Redirects to ${page.redirectedTo ?? "unknown"}.`
    );
    return findings;
  }

  // --- Metadata (spec §8.4) ---
  if (!page.title) {
    push("missing-title", "metadata", "critical", "Missing <title>", "The page has no title tag.");
  } else if (page.titleLength < TITLE_MIN) {
    push("short-title", "metadata", "medium", "Title too short", `Title is ${page.titleLength} chars (recommended ${TITLE_MIN}–${TITLE_MAX}).`);
  } else if (page.titleLength > TITLE_MAX) {
    push("long-title", "metadata", "low", "Title too long", `Title is ${page.titleLength} chars and may be truncated in results.`);
  }

  if (!page.metaDescription) {
    push("missing-description", "metadata", "high", "Missing meta description", "No meta description was found.");
  } else if (page.metaDescLength < DESC_MIN) {
    push("short-description", "metadata", "low", "Meta description short", `Description is ${page.metaDescLength} chars (recommended ${DESC_MIN}–${DESC_MAX}).`);
  } else if (page.metaDescLength > DESC_MAX) {
    push("long-description", "metadata", "low", "Meta description long", `Description is ${page.metaDescLength} chars and may be truncated.`);
  }

  if (!page.canonical) {
    push("missing-canonical", "indexability", "medium", "Missing canonical tag", "No rel=canonical link was found.");
  }

  if (!page.hasViewport) {
    push("missing-viewport", "metadata", "medium", "Missing viewport meta", "No responsive viewport meta tag — hurts mobile usability.");
  }

  if (!page.hasOpenGraph) {
    push("missing-open-graph", "metadata", "low", "Missing Open Graph tags", "No og: metadata — social shares will lack rich previews.");
  }

  // --- Indexability (spec §8.2) ---
  if (page.metaRobots && /noindex/i.test(page.metaRobots)) {
    push("noindex", "indexability", "high", "Page is noindex", `meta robots = "${page.metaRobots}". This page will not be indexed.`);
  }

  // --- Content / headings (spec §10.2) ---
  if (page.h1Count === 0) {
    push("missing-h1", "content", "medium", "Missing H1", "The page has no H1 heading.");
  } else if (page.h1Count > 1) {
    push("multiple-h1", "content", "low", "Multiple H1 tags", `Found ${page.h1Count} H1 tags; a single H1 is recommended.`);
  }

  if (page.wordCount > 0 && page.wordCount < THIN_CONTENT_WORDS) {
    push("thin-content", "content", "low", "Thin content", `Only ${page.wordCount} words of body text.`);
  }

  // --- Images (spec §8 / accessibility) ---
  if (page.imagesNoAlt > 0) {
    push("images-missing-alt", "content", "medium", "Images missing alt text", `${page.imagesNoAlt} of ${page.imagesTotal} images have no alt attribute.`);
  }

  // --- Structured data (spec §8.5) ---
  if (page.structuredDataTypes.includes("__INVALID__")) {
    push("invalid-jsonld", "structured-data", "medium", "Invalid JSON-LD", "A structured-data block failed to parse.");
  } else if (!page.hasStructuredData) {
    push("no-structured-data", "structured-data", "info", "No structured data", "No JSON-LD structured data found — a rich-result opportunity.");
  }

  // --- Performance (spec §9) ---
  if (page.responseMs > SLOW_RESPONSE_MS) {
    push("slow-response", "performance", "medium", "Slow server response", `Server took ${page.responseMs} ms to respond (>${SLOW_RESPONSE_MS} ms).`);
  }

  return findings;
}

/** Site-wide audit rules that require the full page set. */
export function auditSite(pages: PageData[], ctx: CrawlContext): Finding[] {
  const findings: Finding[] = [];
  const htmlPages = pages.filter((p) => p.statusCode >= 200 && p.statusCode < 300);

  // robots.txt (spec §8.1)
  if (ctx.robotsTxt === null) {
    findings.push({
      ruleId: "missing-robots",
      category: "crawlability",
      severity: "low",
      title: "No robots.txt",
      detail: "No robots.txt was found at the site root.",
    });
  }

  // Sitemap (spec §8.1)
  if (!ctx.sitemapFound) {
    findings.push({
      ruleId: "missing-sitemap",
      category: "crawlability",
      severity: "medium",
      title: "No XML sitemap discovered",
      detail: "No sitemap.xml was found via robots.txt or the site root.",
    });
  }

  // Duplicate titles (spec §8.4)
  const byTitle = new Map<string, string[]>();
  for (const p of htmlPages) {
    if (!p.title) continue;
    const key = p.title.trim().toLowerCase();
    byTitle.set(key, [...(byTitle.get(key) ?? []), p.url]);
  }
  for (const [, urls] of byTitle) {
    if (urls.length > 1) {
      findings.push({
        ruleId: "duplicate-title",
        category: "metadata",
        severity: "medium",
        title: "Duplicate title tags",
        detail: `${urls.length} pages share the same title: ${urls.slice(0, 3).join(", ")}${urls.length > 3 ? "…" : ""}`,
        pageUrl: urls[0],
      });
    }
  }

  // Duplicate meta descriptions (spec §8.4)
  const byDesc = new Map<string, string[]>();
  for (const p of htmlPages) {
    if (!p.metaDescription) continue;
    const key = p.metaDescription.trim().toLowerCase();
    byDesc.set(key, [...(byDesc.get(key) ?? []), p.url]);
  }
  for (const [, urls] of byDesc) {
    if (urls.length > 1) {
      findings.push({
        ruleId: "duplicate-description",
        category: "metadata",
        severity: "low",
        title: "Duplicate meta descriptions",
        detail: `${urls.length} pages share the same meta description.`,
        pageUrl: urls[0],
      });
    }
  }

  // Broken links (spec §8.1 / §8.6)
  for (const link of ctx.brokenLinks) {
    findings.push({
      ruleId: "broken-link",
      category: "links",
      severity: "high",
      title: "Broken link",
      detail: `Link to ${link.to} returned ${link.status === 0 ? "no response" : link.status}.`,
      pageUrl: link.from,
    });
  }

  return findings;
}
