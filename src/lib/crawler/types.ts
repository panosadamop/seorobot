// Shared types for the crawler + audit engine.

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type IssueCategory =
  | "crawlability"
  | "indexability"
  | "metadata"
  | "performance"
  | "structured-data"
  | "links"
  | "content";

/** Parsed representation of a single fetched page. */
export interface PageData {
  url: string;
  statusCode: number;
  contentType: string | null;
  depth: number;
  responseMs: number;
  redirectedTo: string | null;

  title: string | null;
  titleLength: number;
  metaDescription: string | null;
  metaDescLength: number;
  canonical: string | null;
  metaRobots: string | null;
  h1Count: number;
  h2Count: number;
  wordCount: number;
  imagesTotal: number;
  imagesNoAlt: number;
  internalLinks: number;
  externalLinks: number;
  hasViewport: boolean;
  hasOpenGraph: boolean;
  hasStructuredData: boolean;
  structuredDataTypes: string[];

  /** Heading text (h1–h3), used for keyword proposal. Transient — not persisted. */
  headings: string[];
  /** Capped body-text sample, used for keyword proposal. Transient — not persisted. */
  contentSample: string;

  /** Discovered links, used for broken-link + crawl-frontier building. */
  outboundLinks: { href: string; internal: boolean }[];
}

export interface CrawlContext {
  origin: string; // e.g. https://example.com
  robotsTxt: string | null;
  sitemapFound: boolean;
  sitemapUrls: number;
  brokenLinks: { from: string; to: string; status: number }[];
}

/** A finding produced by an audit rule. */
export interface Finding {
  ruleId: string;
  category: IssueCategory;
  severity: Severity;
  title: string;
  detail: string;
  pageUrl?: string;
}
