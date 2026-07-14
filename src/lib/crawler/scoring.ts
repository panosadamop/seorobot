import type { Finding, Severity } from "./types";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 15,
  high: 8,
  medium: 4,
  low: 1.5,
  info: 0,
};

/**
 * Compute a 0–100 site health score. Starts at 100 and subtracts a
 * penalty per finding, normalized by the number of pages crawled so a
 * large site is not penalized purely for having more pages.
 */
export function computeScore(findings: Finding[], pagesCrawled: number): number {
  const pages = Math.max(pagesCrawled, 1);
  let penalty = 0;
  for (const f of findings) {
    penalty += SEVERITY_WEIGHT[f.severity];
  }
  // Normalize penalty by page count so larger sites aren't punished merely for
  // size, then apply a gentle scaling factor. Tuned so a page with a single
  // missing meta description scores ~80, while critical issues bite harder.
  const normalized = (penalty / pages) * 2.4;
  const score = Math.round(Math.max(0, Math.min(100, 100 - normalized)));
  return score;
}

export function severityRank(s: Severity): number {
  return { critical: 0, high: 1, medium: 2, low: 3, info: 4 }[s];
}
