import type { PageData } from "../crawler/types";

// Keyword research proposal engine (spec §11.1).
// Keywords are extracted from ACTUAL crawled content (titles, headings, body),
// so proposals are grounded in what the site is really about. Volume /
// difficulty / CPC are SIMULATED but deterministic (hash-derived) — in
// production these come from a search-data provider adapter. Metrics are
// labelled as estimates in the UI, per the spec's transparency principle.

export type KeywordType = "seed" | "long-tail" | "question";
export type KeywordIntent = "informational" | "commercial" | "transactional" | "navigational";

export interface KeywordProposal {
  term: string;
  type: KeywordType;
  intent: KeywordIntent;
  volume: number; // estimated monthly searches
  difficulty: number; // 1–100
  cpc: number; // estimated $ CPC
  competition: "low" | "medium" | "high";
  opportunity: number; // ranking-opportunity score (higher = better)
  sourceUrl: string | null;
}

const STOPWORDS = new Set(
  `a an and are as at be but by for from has have he her his i in is it its of on or that the their them they this to was were will with you your our we us not can all any more most other some such no nor too very s t just don should now what which who whom about into over after under again then once here there when where why how also may might must shall would could been being do does did doing had having if because while during before between out up down off above below only own same than so`.split(
    /\s+/
  )
);

const QUESTION_WORDS = ["how", "what", "why", "when", "where", "which", "who", "is", "are", "can", "does"];
const COMMERCIAL = ["buy", "price", "pricing", "cost", "cheap", "deal", "discount", "order", "shop", "sale", "coupon", "quote"];
const TRANSACTIONAL = ["download", "signup", "subscribe", "book", "register", "trial", "demo", "get", "install"];
const INFORMATIONAL_HINT = ["guide", "tutorial", "how", "what", "tips", "learn", "examples", "meaning", "definition", "ideas"];
const COMPARISON = ["best", "top", "review", "reviews", "vs", "alternative", "alternatives", "comparison", "compare"];

/** Stable 32-bit hash for deterministic metric simulation. */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
}

function classifyIntent(term: string): KeywordIntent {
  const words = term.split(" ");
  if (words.some((w) => TRANSACTIONAL.includes(w))) return "transactional";
  if (words.some((w) => COMMERCIAL.includes(w)) || words.some((w) => COMPARISON.includes(w))) return "commercial";
  if (words.some((w) => QUESTION_WORDS.includes(w)) || words.some((w) => INFORMATIONAL_HINT.includes(w)))
    return "informational";
  return "informational";
}

const INTENT_CPC: Record<KeywordIntent, number> = {
  transactional: 3.4,
  commercial: 2.6,
  navigational: 0.5,
  informational: 0.9,
};

const INTENT_VALUE: Record<KeywordIntent, number> = {
  transactional: 1.4,
  commercial: 1.25,
  navigational: 0.8,
  informational: 1.0,
};

/** Derive simulated but stable metrics for a term. */
function simulateMetrics(term: string, type: KeywordType, intent: KeywordIntent): Omit<KeywordProposal, "term" | "type" | "intent" | "opportunity" | "sourceUrl"> {
  const h = hash(term);
  const words = term.split(" ").length;

  // Longer phrases → lower volume (long-tail), shorter → higher.
  const base = 40 + (h % 8000);
  const lengthFactor = words <= 1 ? 1 : words === 2 ? 0.55 : 0.28;
  const volume = Math.max(10, Math.round((base * lengthFactor) / 10) * 10);

  // Difficulty broadly rises with volume, plus per-term jitter.
  const jitter = (hash(term + "d") % 30) - 15;
  const difficulty = Math.max(3, Math.min(98, Math.round(volume / 130 + 25 + jitter)));

  const cpc = Number((INTENT_CPC[intent] * (0.6 + (hash(term + "c") % 100) / 100)).toFixed(2));
  const competition = difficulty >= 66 ? "high" : difficulty >= 36 ? "medium" : "low";

  return { volume, difficulty, cpc, competition };
}

function opportunityScore(k: Omit<KeywordProposal, "opportunity">): number {
  // Reward volume and intent value; penalize difficulty. Long-tail with decent
  // volume and low difficulty scores highest — the realistic quick wins.
  return Number(((k.volume * INTENT_VALUE[k.intent]) / (k.difficulty + 10)).toFixed(1));
}

interface Candidate {
  term: string;
  weight: number;
  source: string | null;
}

/** Build weighted n-gram candidates from a single page's content. */
function candidatesFromPage(page: PageData): Candidate[] {
  const out: Candidate[] = [];
  const add = (term: string, weight: number) => out.push({ term, weight, source: page.url });

  const titleTokens = tokenize(page.title ?? "");
  const headingTokens = tokenize(page.headings.join(" "));
  const bodyTokens = tokenize(page.contentSample);

  // Unigrams — title/heading terms weighted far higher than body.
  const uni = new Map<string, number>();
  titleTokens.forEach((t) => uni.set(t, (uni.get(t) ?? 0) + 5));
  headingTokens.forEach((t) => uni.set(t, (uni.get(t) ?? 0) + 3));
  bodyTokens.forEach((t) => uni.set(t, (uni.get(t) ?? 0) + 1));
  for (const [t, w] of uni) if (w >= 3) add(t, w);

  // Bigrams & trigrams from headings + title (strong topical signal).
  const phraseSource = [...titleTokens, ...headingTokens];
  for (let i = 0; i < phraseSource.length - 1; i++) {
    add(`${phraseSource[i]} ${phraseSource[i + 1]}`, 3);
    if (i < phraseSource.length - 2) add(`${phraseSource[i]} ${phraseSource[i + 1]} ${phraseSource[i + 2]}`, 2);
  }
  return out;
}

/**
 * Propose keywords across the whole crawl. Returns seed, long-tail, and
 * question-based keywords sorted within each group by opportunity.
 */
export function proposeKeywords(pages: PageData[], limit = 40): KeywordProposal[] {
  const htmlPages = pages.filter((p) => p.statusCode >= 200 && p.statusCode < 300);

  // Aggregate candidate weights across pages.
  const agg = new Map<string, { weight: number; source: string | null }>();
  for (const page of htmlPages) {
    for (const c of candidatesFromPage(page)) {
      const cur = agg.get(c.term);
      if (cur) cur.weight += c.weight;
      else agg.set(c.term, { weight: c.weight, source: c.source });
    }
  }

  const ranked = Array.from(agg.entries())
    .map(([term, v]) => ({ term, ...v }))
    .sort((a, b) => b.weight - a.weight);

  const seen = new Set<string>();
  const proposals: KeywordProposal[] = [];

  const build = (term: string, type: KeywordType, source: string | null): KeywordProposal | null => {
    const key = term.toLowerCase().trim();
    if (seen.has(key) || key.length < 3) return null;
    seen.add(key);
    const intent = classifyIntent(term);
    const metrics = simulateMetrics(term, type, intent);
    const partial = { term, type, intent, sourceUrl: source, ...metrics };
    return { ...partial, opportunity: opportunityScore(partial) };
  };

  // Seed keywords: top single-word terms.
  const seedTerms = ranked.filter((r) => !r.term.includes(" ")).slice(0, 12);
  for (const r of seedTerms) {
    const p = build(r.term, "seed", r.source);
    if (p) proposals.push(p);
  }

  // Long-tail: top multi-word phrases.
  const phraseTerms = ranked.filter((r) => r.term.includes(" ")).slice(0, 18);
  for (const r of phraseTerms) {
    const p = build(r.term, "long-tail", r.source);
    if (p) proposals.push(p);
  }

  // Question keywords: template the strongest head terms.
  const heads = seedTerms.slice(0, 6).map((r) => r.term);
  const templates = (h: string) => [
    `how to use ${h}`,
    `what is ${h}`,
    `best ${h}`,
    `${h} vs alternatives`,
    `${h} examples`,
  ];
  for (const h of heads) {
    for (const q of templates(h)) {
      const p = build(q, "question", null);
      if (p) proposals.push(p);
    }
  }

  return proposals.sort((a, b) => b.opportunity - a.opportunity).slice(0, limit);
}
