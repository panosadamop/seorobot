import { fetchUrl, parseHtml, probeStatus } from "./fetcher";
import type { CrawlContext, PageData } from "./types";

export interface CrawlOutput {
  pages: PageData[];
  context: CrawlContext;
}

interface CrawlOptions {
  startUrl: string;
  maxPages: number;
  onProgress?: (crawled: number, queued: number) => void;
}

/** Normalize a URL for de-duplication (strip hash and trailing slash). */
function normalize(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    let s = u.toString();
    if (s.endsWith("/") && u.pathname !== "/") s = s.slice(0, -1);
    return s;
  } catch {
    return url;
  }
}

async function discoverRobots(origin: string): Promise<string | null> {
  const res = await fetchUrl(`${origin}/robots.txt`);
  if (res.status === 200 && res.contentType && !res.body.startsWith("__ERROR__")) {
    // robots.txt is text; fetchUrl only returns body for text/html, so refetch as text.
    try {
      const r = await fetch(`${origin}/robots.txt`, { headers: { "User-Agent": "SeoRobot/0.1" } });
      if (r.ok) return await r.text();
    } catch {
      /* ignore */
    }
  }
  // Fallback direct fetch (covers text/plain content type).
  try {
    const r = await fetch(`${origin}/robots.txt`, { headers: { "User-Agent": "SeoRobot/0.1" } });
    if (r.ok) return await r.text();
  } catch {
    /* ignore */
  }
  return null;
}

async function discoverSitemap(
  origin: string,
  robotsTxt: string | null
): Promise<{ found: boolean; urlCount: number }> {
  const candidates = new Set<string>();
  // From robots.txt
  if (robotsTxt) {
    for (const line of robotsTxt.split("\n")) {
      const m = line.match(/^\s*sitemap:\s*(.+)$/i);
      if (m) candidates.add(m[1].trim());
    }
  }
  candidates.add(`${origin}/sitemap.xml`);
  candidates.add(`${origin}/sitemap_index.xml`);

  for (const sm of candidates) {
    try {
      const r = await fetch(sm, { headers: { "User-Agent": "SeoRobot/0.1" } });
      if (r.ok) {
        const text = await r.text();
        const count = (text.match(/<loc>/g) || []).length;
        return { found: true, urlCount: count };
      }
    } catch {
      /* try next */
    }
  }
  return { found: false, urlCount: 0 };
}

/**
 * Breadth-first crawl of internal pages up to maxPages, then a broken-link
 * pass over a bounded sample of discovered links.
 */
export async function runCrawl(opts: CrawlOptions): Promise<CrawlOutput> {
  const startUrl = normalize(opts.startUrl);
  const origin = new URL(startUrl).origin;

  const robotsTxt = await discoverRobots(origin);
  const sitemap = await discoverSitemap(origin, robotsTxt);

  const visited = new Set<string>();
  const queue: { url: string; depth: number }[] = [{ url: startUrl, depth: 0 }];
  const pages: PageData[] = [];
  const allLinks = new Set<string>();

  while (queue.length > 0 && pages.length < opts.maxPages) {
    const { url, depth } = queue.shift()!;
    const norm = normalize(url);
    if (visited.has(norm)) continue;
    visited.add(norm);

    const fetched = await fetchUrl(url);
    const page = parseHtml(url, origin, fetched, depth);
    pages.push(page);
    opts.onProgress?.(pages.length, queue.length);

    // Enqueue internal links for further crawling.
    for (const link of page.outboundLinks) {
      const ln = normalize(link.href);
      if (link.internal) {
        allLinks.add(ln);
        if (!visited.has(ln) && pages.length + queue.length < opts.maxPages) {
          queue.push({ url: ln, depth: depth + 1 });
        }
      } else {
        allLinks.add(ln);
      }
    }
  }

  // Broken-link pass: probe a bounded sample of links not already crawled.
  const brokenLinks: CrawlContext["brokenLinks"] = [];
  const linkOrigin = new Map<string, string>(); // link -> a page that references it
  for (const page of pages) {
    for (const l of page.outboundLinks) {
      const ln = normalize(l.href);
      if (!linkOrigin.has(ln)) linkOrigin.set(ln, page.url);
    }
  }

  const toProbe = Array.from(allLinks)
    .filter((l) => !visited.has(l))
    .slice(0, 40); // bound external/uncrawled probing

  const results = await Promise.allSettled(
    toProbe.map(async (link) => ({ link, status: await probeStatus(link) }))
  );
  for (const r of results) {
    if (r.status === "fulfilled") {
      const { link, status } = r.value;
      if (status === 0 || status >= 400) {
        brokenLinks.push({ from: linkOrigin.get(link) ?? startUrl, to: link, status });
      }
    }
  }

  return {
    pages,
    context: {
      origin,
      robotsTxt,
      sitemapFound: sitemap.found,
      sitemapUrls: sitemap.urlCount,
      brokenLinks,
    },
  };
}
