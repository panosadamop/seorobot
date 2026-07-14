import * as cheerio from "cheerio";
import type { PageData } from "./types";

const USER_AGENT = "SeoRobot/0.1 (+https://seorobot.local) technical-audit-bot";
const FETCH_TIMEOUT_MS = 15000;

export interface FetchResult {
  finalUrl: string;
  status: number;
  contentType: string | null;
  redirectedTo: string | null;
  body: string;
  responseMs: number;
}

/** Fetch a URL with a timeout, following redirects manually so we can observe them. */
export async function fetchUrl(url: string): Promise<FetchResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,*/*" },
    });
    const responseMs = Date.now() - start;
    const status = res.status;
    const contentType = res.headers.get("content-type");

    // Manual redirect handling: capture the target but do not auto-follow here.
    if (status >= 300 && status < 400) {
      const location = res.headers.get("location");
      const redirectedTo = location ? new URL(location, url).toString() : null;
      return { finalUrl: url, status, contentType, redirectedTo, body: "", responseMs };
    }

    let body = "";
    if (contentType && contentType.includes("text/html")) {
      body = await res.text();
    } else {
      // drain to free the socket
      await res.arrayBuffer().catch(() => undefined);
    }
    return { finalUrl: url, status, contentType, redirectedTo: null, body, responseMs };
  } catch (err) {
    const responseMs = Date.now() - start;
    const message = err instanceof Error ? err.message : "fetch failed";
    // status 0 signals a network/timeout failure to callers
    return {
      finalUrl: url,
      status: 0,
      contentType: null,
      redirectedTo: null,
      body: `__ERROR__:${message}`,
      responseMs,
    };
  } finally {
    clearTimeout(timeout);
  }
}

/** Lightweight HEAD/GET probe used for broken-link checking. */
export async function probeStatus(url: string): Promise<number> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    // Some servers reject HEAD; fall back to a ranged GET.
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT },
    }).catch(() => null);

    if (!res || res.status === 405 || res.status === 501) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: { "User-Agent": USER_AGENT, Range: "bytes=0-0" },
      }).catch(() => null);
    }
    return res ? res.status : 0;
  } finally {
    clearTimeout(timeout);
  }
}

function textWordCount(text: string): number {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return 0;
  return cleaned.split(" ").length;
}

/** Parse an HTML body into structured PageData fields. */
export function parseHtml(
  url: string,
  origin: string,
  fetched: FetchResult,
  depth: number
): PageData {
  const $ = cheerio.load(fetched.body || "");

  const title = ($("head > title").first().text() || "").trim() || null;
  const metaDescription =
    ($('meta[name="description"]').attr("content") || "").trim() || null;
  const canonical = $('link[rel="canonical"]').attr("href")?.trim() || null;
  const metaRobots = $('meta[name="robots"]').attr("content")?.trim() || null;
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const hasOpenGraph = $('meta[property^="og:"]').length > 0;

  // Structured data (JSON-LD)
  const sdTypes = new Set<string>();
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text();
    try {
      const json = JSON.parse(raw);
      const collect = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        const t = (node as Record<string, unknown>)["@type"];
        if (typeof t === "string") sdTypes.add(t);
        else if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && sdTypes.add(x));
      };
      if (Array.isArray(json)) json.forEach(collect);
      else {
        collect(json);
        const graph = (json as Record<string, unknown>)["@graph"];
        if (Array.isArray(graph)) graph.forEach(collect);
      }
    } catch {
      sdTypes.add("__INVALID__");
    }
  });

  // Images
  const images = $("img");
  let imagesNoAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") imagesNoAlt++;
  });

  // Links
  const outboundLinks: PageData["outboundLinks"] = [];
  let internalLinks = 0;
  let externalLinks = 0;
  $("a[href]").each((_, el) => {
    const raw = $(el).attr("href");
    if (!raw) return;
    if (raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:"))
      return;
    let abs: string;
    try {
      abs = new URL(raw, url).toString();
    } catch {
      return;
    }
    if (!abs.startsWith("http")) return;
    const internal = abs.startsWith(origin);
    if (internal) internalLinks++;
    else externalLinks++;
    outboundLinks.push({ href: abs.split("#")[0], internal });
  });

  // Heading text (for keyword proposal), captured before stripping.
  const headings: string[] = [];
  $("h1, h2, h3").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t) headings.push(t);
  });

  // Body text word count (strip script/style)
  $("script, style, noscript").remove();
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();
  const wordCount = textWordCount(bodyText);
  const contentSample = bodyText.slice(0, 8000);

  return {
    url,
    statusCode: fetched.status,
    contentType: fetched.contentType,
    depth,
    responseMs: fetched.responseMs,
    redirectedTo: fetched.redirectedTo,
    title,
    titleLength: title ? title.length : 0,
    metaDescription,
    metaDescLength: metaDescription ? metaDescription.length : 0,
    canonical,
    metaRobots,
    h1Count: $("h1").length,
    h2Count: $("h2").length,
    wordCount,
    imagesTotal: images.length,
    imagesNoAlt,
    internalLinks,
    externalLinks,
    hasViewport,
    hasOpenGraph,
    hasStructuredData: sdTypes.size > 0,
    structuredDataTypes: Array.from(sdTypes),
    headings,
    contentSample,
    outboundLinks,
  };
}
