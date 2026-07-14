// Deterministic market-data simulation engine.
//
// We have no live Semrush / backlink / SERP provider (integrations are mocked),
// so every metric here is SYNTHETIC but STABLE: the same input always yields the
// same output, derived from a seeded PRNG. This lets the competitive-research,
// keyword, backlink, and rank tools behave like the real thing for demos without
// fabricating a different answer on every reload. All such data is badged
// "Simulated" in the UI (see components/tools.tsx <SimBadge/>).

/** FNV-1a 32-bit hash. */
export function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 PRNG — seeded, deterministic sequence in [0,1). */
export function seeded(seed: string | number): () => number {
  let a = typeof seed === "number" ? seed >>> 0 : hashStr(seed);
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rint = (r: () => number, min: number, max: number) => Math.floor(r() * (max - min + 1)) + min;
const pick = <T,>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length)];

export function cleanDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
}

// --- month labels for trend charts ------------------------------------------

export function lastMonths(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(d.toLocaleString("en", { month: "short" }));
  }
  return out;
}

// --- shared vocab ------------------------------------------------------------

export type Intent = "informational" | "commercial" | "transactional" | "navigational";
export const INTENTS: Intent[] = ["informational", "commercial", "transactional", "navigational"];
const SERP_FEATURES = ["Featured snippet", "People also ask", "Image pack", "Video", "Sitelinks", "Reviews", "Local pack", "Top ads", "Knowledge panel", "FAQ"];
const KW_MODIFIERS = ["best", "top", "cheap", "free", "online", "near me", "for beginners", "vs", "alternatives", "review", "guide", "how to", "software", "tools", "services", "price", "examples", "template", "checklist", "2026"];
const KW_HEADS = ["marketing", "seo", "analytics", "ecommerce", "hosting", "crm", "email", "automation", "design", "content", "keyword", "backlink", "ranking", "traffic", "conversion"];
const TLDS = ["com", "io", "org", "net", "co"];
const LINK_TYPES = ["follow", "nofollow", "ugc", "sponsored"] as const;
const CATEGORIES = ["Blog", "News", "Business", "Forum", "Directory", "Educational", "E-commerce", "Technology"];

function intentFor(r: () => number, keyword: string): Intent {
  const k = keyword.toLowerCase();
  if (/(buy|price|cheap|order|deal|coupon|discount)/.test(k)) return "commercial";
  if (/(download|signup|sign up|demo|trial|free|subscribe|login)/.test(k)) return "transactional";
  if (/(how|what|why|guide|tutorial|examples|tips)/.test(k)) return "informational";
  return pick(r, INTENTS);
}

function difficultyFrom(r: () => number, volume: number): number {
  const jitter = rint(r, -12, 12);
  return Math.max(2, Math.min(99, Math.round(volume / 900 + 22 + jitter)));
}

// --- Domain metrics ----------------------------------------------------------

export interface DomainMetrics {
  domain: string;
  authorityScore: number; // 0-100
  organicKeywords: number;
  organicTraffic: number; // monthly
  organicCost: number; // $ equivalent
  paidKeywords: number;
  paidTraffic: number;
  backlinks: number;
  referringDomains: number;
  trafficTrend: { label: string; value: number }[];
  keywordDistribution: { top3: number; top10: number; top20: number; top100: number };
  topCountries: { country: string; share: number }[];
  branded: number; // % branded traffic
}

const COUNTRIES = ["United States", "United Kingdom", "Germany", "India", "Canada", "Australia", "France", "Spain", "Greece", "Netherlands"];

export function domainMetrics(input: string): DomainMetrics {
  const domain = cleanDomain(input) || "example.com";
  const r = seeded("domain:" + domain);
  const authorityScore = rint(r, 8, 92);
  const scale = 0.4 + authorityScore / 60; // bigger sites → more of everything
  const organicKeywords = Math.round(rint(r, 200, 90000) * scale);
  const organicTraffic = Math.round(rint(r, 500, 250000) * scale);
  const organicCost = Math.round(organicTraffic * (0.4 + r() * 2.5));
  const backlinks = Math.round(rint(r, 500, 2_000_000) * scale);
  const referringDomains = Math.round(backlinks / rint(r, 15, 120));

  const baseline = organicTraffic / 12;
  const trend = lastMonths(12).map((label, i) => ({
    label,
    value: Math.max(0, Math.round(baseline * (0.7 + r() * 0.6) * (1 + i * 0.03))),
  }));

  const t3 = rint(r, 5, 20);
  const t10 = rint(r, 15, 30);
  const t20 = rint(r, 20, 35);
  return {
    domain,
    authorityScore,
    organicKeywords,
    organicTraffic,
    organicCost,
    paidKeywords: Math.round(organicKeywords * (r() * 0.15)),
    paidTraffic: Math.round(organicTraffic * (r() * 0.2)),
    backlinks,
    referringDomains,
    trafficTrend: trend,
    keywordDistribution: {
      top3: Math.round((organicKeywords * t3) / 100),
      top10: Math.round((organicKeywords * t10) / 100),
      top20: Math.round((organicKeywords * t20) / 100),
      top100: Math.round((organicKeywords * (100 - t3 - t10 - t20)) / 100),
    },
    topCountries: (() => {
      const rr = seeded("countries:" + domain);
      const shares = [rint(rr, 30, 55), rint(rr, 12, 25), rint(rr, 8, 15), rint(rr, 4, 9)];
      const picks = [...COUNTRIES].sort(() => rr() - 0.5).slice(0, 4);
      return picks.map((country, i) => ({ country, share: shares[i] }));
    })(),
    branded: rint(r, 8, 45),
  };
}

// --- Organic keywords for a domain ------------------------------------------

export interface OrganicKeyword {
  keyword: string;
  position: number;
  prevPosition: number;
  volume: number;
  traffic: number; // estimated monthly visits from this kw
  cpc: number;
  difficulty: number;
  intent: Intent;
  url: string;
  features: string[];
}

function makeKeyword(r: () => number): string {
  const head = pick(r, KW_HEADS);
  const roll = r();
  if (roll < 0.35) return head;
  if (roll < 0.7) return `${pick(r, KW_MODIFIERS)} ${head}`;
  return `${pick(r, KW_MODIFIERS)} ${head} ${pick(r, KW_MODIFIERS)}`;
}

export function organicKeywords(input: string, n = 40): OrganicKeyword[] {
  const domain = cleanDomain(input) || "example.com";
  const r = seeded("okw:" + domain);
  const out: OrganicKeyword[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < n && guard++ < n * 4) {
    const keyword = makeKeyword(r);
    if (seen.has(keyword)) continue;
    seen.add(keyword);
    const volume = Math.round(rint(r, 20, 60000) / 10) * 10;
    const position = rint(r, 1, 100);
    const prevPosition = Math.max(1, position + rint(r, -8, 8));
    const ctr = position <= 3 ? 0.25 : position <= 10 ? 0.08 : position <= 20 ? 0.02 : 0.005;
    const feats = r() < 0.5 ? [pick(r, SERP_FEATURES)] : [];
    out.push({
      keyword,
      position,
      prevPosition,
      volume,
      traffic: Math.round(volume * ctr),
      cpc: Number((r() * 6).toFixed(2)),
      difficulty: difficultyFrom(r, volume),
      intent: intentFor(r, keyword),
      url: `https://${domain}/${keyword.replace(/\s+/g, "-")}`,
      features: feats,
    });
  }
  return out.sort((a, b) => b.traffic - a.traffic);
}

// --- Top pages ---------------------------------------------------------------

export interface TopPage {
  url: string;
  traffic: number;
  trafficShare: number;
  keywords: number;
  backlinks: number;
}

export function topPages(input: string, n = 20): TopPage[] {
  const domain = cleanDomain(input) || "example.com";
  const r = seeded("pages:" + domain);
  const slugs = ["", "blog", "pricing", "products", "about", "contact", "features", "guide", "docs", "resources", "case-studies", "blog/seo-tips", "blog/marketing-guide", "solutions", "compare", "reviews", "faq", "download", "signup", "integrations"];
  const total = domainMetrics(domain).organicTraffic;
  let remaining = total;
  const rows = slugs.slice(0, n).map((slug, i) => {
    const share = i === 0 ? rint(r, 15, 30) : Math.max(1, rint(r, 1, 12));
    const traffic = Math.round((total * share) / 100);
    remaining -= traffic;
    return {
      url: `https://${domain}/${slug}`,
      traffic,
      trafficShare: share,
      keywords: rint(r, 5, 1200),
      backlinks: rint(r, 0, 5000),
    };
  });
  return rows.sort((a, b) => b.traffic - a.traffic);
}

// --- Keyword overview --------------------------------------------------------

export interface KeywordOverview {
  keyword: string;
  volume: number;
  globalVolume: number;
  difficulty: number;
  cpc: number;
  competition: "low" | "medium" | "high";
  competitionIndex: number;
  intent: Intent;
  results: number;
  trend: { label: string; value: number }[];
  features: string[];
}

export function keywordOverview(input: string): KeywordOverview {
  const keyword = input.trim().toLowerCase() || "seo tools";
  const r = seeded("kw:" + keyword);
  const volume = Math.round(rint(r, 30, 120000) / 10) * 10;
  const compIndex = Number(r().toFixed(2));
  const base = volume / 12;
  return {
    keyword,
    volume,
    globalVolume: Math.round(volume * (1.4 + r() * 3)),
    difficulty: difficultyFrom(r, volume),
    cpc: Number((r() * 8).toFixed(2)),
    competition: compIndex > 0.66 ? "high" : compIndex > 0.33 ? "medium" : "low",
    competitionIndex: compIndex,
    intent: intentFor(r, keyword),
    results: rint(r, 100_000, 900_000_000),
    trend: lastMonths(12).map((label) => ({ label, value: Math.max(0, Math.round(base * (0.6 + r() * 0.9))) })),
    features: SERP_FEATURES.filter(() => r() < 0.35),
  };
}

// --- Keyword ideas (Magic Tool) ---------------------------------------------

export interface KeywordIdea {
  keyword: string;
  volume: number;
  difficulty: number;
  cpc: number;
  intent: Intent;
  competition: number;
  features: string[];
  group: string;
}

export function keywordIdeas(seed: string, n = 60): KeywordIdea[] {
  const base = seed.trim().toLowerCase() || "marketing";
  const r = seeded("ideas:" + base);
  const groups = ["how to", "best", "tools", "vs", "for", "near me", "price", "free"];
  const out: KeywordIdea[] = [];
  const seen = new Set<string>();
  const templates = [
    (m: string) => `${base} ${m}`,
    (m: string) => `${m} ${base}`,
    (m: string) => `${base} for ${m}`,
    (m: string) => `how to ${base} ${m}`,
    (m: string) => `best ${base} ${m}`,
  ];
  let guard = 0;
  while (out.length < n && guard++ < n * 6) {
    const t = pick(r, templates);
    const keyword = t(pick(r, KW_MODIFIERS)).replace(/\s+/g, " ").trim();
    if (seen.has(keyword) || keyword.split(" ").length > 6) continue;
    seen.add(keyword);
    const volume = Math.round(rint(r, 10, 40000) / 10) * 10;
    out.push({
      keyword,
      volume,
      difficulty: difficultyFrom(r, volume),
      cpc: Number((r() * 7).toFixed(2)),
      intent: intentFor(r, keyword),
      competition: Number(r().toFixed(2)),
      features: SERP_FEATURES.filter(() => r() < 0.2),
      group: pick(r, groups),
    });
  }
  return out.sort((a, b) => b.volume - a.volume);
}

// --- Keyword gap -------------------------------------------------------------

export interface GapKeyword {
  keyword: string;
  volume: number;
  difficulty: number;
  intent: Intent;
  positions: Record<string, number | null>; // domain -> position or null
  status: "missing" | "weak" | "shared" | "strong";
}

export function keywordGap(you: string, competitors: string[]): GapKeyword[] {
  const all = [cleanDomain(you), ...competitors.map(cleanDomain)].filter(Boolean);
  const r = seeded("gap:" + all.join("|"));
  const out: GapKeyword[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < 50 && guard++ < 300) {
    const keyword = makeKeyword(r);
    if (seen.has(keyword)) continue;
    seen.add(keyword);
    const volume = Math.round(rint(r, 30, 40000) / 10) * 10;
    const positions: Record<string, number | null> = {};
    for (const d of all) positions[d] = r() < 0.55 ? rint(r, 1, 100) : null;
    const youPos = positions[all[0]];
    const compBest = Math.min(
      ...all.slice(1).map((d) => positions[d] ?? 999)
    );
    let status: GapKeyword["status"];
    if (youPos === null && compBest < 999) status = "missing";
    else if (youPos !== null && youPos > 20 && compBest <= 10) status = "weak";
    else if (youPos !== null && youPos <= 10 && compBest > 20) status = "strong";
    else status = "shared";
    out.push({ keyword, volume, difficulty: difficultyFrom(r, volume), intent: intentFor(r, keyword), positions, status });
  }
  return out.sort((a, b) => b.volume - a.volume);
}

// --- Backlinks ---------------------------------------------------------------

export interface Backlink {
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchor: string;
  authority: number;
  type: (typeof LINK_TYPES)[number];
  firstSeen: string;
  lost: boolean;
}

function randomDate(r: () => number): string {
  const now = new Date();
  const past = new Date(now.getFullYear() - 2, 0, 1).getTime();
  const t = past + r() * (now.getTime() - past);
  return new Date(t).toISOString().slice(0, 10);
}

export function backlinks(input: string, n = 50): Backlink[] {
  const domain = cleanDomain(input) || "example.com";
  const r = seeded("bl:" + domain);
  const anchors = [domain, "click here", "read more", "this article", "SEO guide", "best tools", "learn more", "source", "official site", "homepage"];
  const out: Backlink[] = [];
  for (let i = 0; i < n; i++) {
    const src = `${pick(r, ["blog", "news", "info", "the", "my", "daily", "tech", "best"])}${rint(r, 1, 999)}.${pick(r, TLDS)}`;
    out.push({
      sourceDomain: src,
      sourceUrl: `https://${src}/${pick(r, ["post", "article", "page", "review"])}-${rint(r, 1, 500)}`,
      targetUrl: `https://${domain}/${pick(r, ["", "blog", "pricing", "products", "about"])}`,
      anchor: pick(r, anchors),
      authority: rint(r, 3, 95),
      type: pick(r, [...LINK_TYPES]),
      firstSeen: randomDate(r),
      lost: r() < 0.12,
    });
  }
  return out.sort((a, b) => b.authority - a.authority);
}

export interface ReferringDomain {
  domain: string;
  authority: number;
  backlinks: number;
  firstSeen: string;
  category: string;
  follow: boolean;
}

export function referringDomains(input: string, n = 40): ReferringDomain[] {
  const domain = cleanDomain(input) || "example.com";
  const r = seeded("rd:" + domain);
  const out: ReferringDomain[] = [];
  for (let i = 0; i < n; i++) {
    const d = `${pick(r, ["blog", "news", "info", "hub", "daily", "tech", "world", "media"])}${rint(r, 1, 999)}.${pick(r, TLDS)}`;
    out.push({
      domain: d,
      authority: rint(r, 3, 95),
      backlinks: rint(r, 1, 4000),
      firstSeen: randomDate(r),
      category: pick(r, CATEGORIES),
      follow: r() < 0.75,
    });
  }
  return out.sort((a, b) => b.authority - a.authority);
}

// --- Backlink audit (toxicity) ----------------------------------------------

export interface ToxicBacklink extends Backlink {
  toxicityScore: number; // 0-100
  reasons: string[];
}

const TOXIC_REASONS = ["Link from low-authority domain", "Site in a spammy neighborhood", "Sitewide footer link", "Over-optimized exact-match anchor", "Link network pattern", "Non-indexed source page", "High outbound link count", "Unrelated topic"];

export function backlinkAudit(input: string, n = 40): { links: ToxicBacklink[]; overall: number } {
  const domain = cleanDomain(input) || "example.com";
  const base = backlinks(domain, n);
  const r = seeded("audit:" + domain);
  const links: ToxicBacklink[] = base.map((b) => {
    const risk = 100 - b.authority + rint(r, -10, 25);
    const toxicityScore = Math.max(0, Math.min(100, risk));
    const reasons = TOXIC_REASONS.filter(() => r() < toxicityScore / 220);
    return { ...b, toxicityScore, reasons: reasons.length ? reasons : toxicityScore > 60 ? [pick(r, TOXIC_REASONS)] : [] };
  });
  const overall = Math.round(links.reduce((s, l) => s + l.toxicityScore, 0) / links.length);
  return { links: links.sort((a, b) => b.toxicityScore - a.toxicityScore), overall };
}

// --- Backlink gap ------------------------------------------------------------

export interface BacklinkGapRow {
  domain: string;
  authority: number;
  category: string;
  linksTo: Record<string, boolean>; // targetDomain -> has link
  status: "missing" | "shared";
}

export function backlinkGap(you: string, competitors: string[]): BacklinkGapRow[] {
  const all = [cleanDomain(you), ...competitors.map(cleanDomain)].filter(Boolean);
  const r = seeded("blgap:" + all.join("|"));
  const out: BacklinkGapRow[] = [];
  for (let i = 0; i < 40; i++) {
    const d = `${pick(r, ["blog", "news", "review", "guide", "hub", "media"])}${rint(r, 1, 999)}.${pick(r, TLDS)}`;
    const linksTo: Record<string, boolean> = {};
    for (const dom of all) linksTo[dom] = r() < 0.5;
    if (!Object.values(linksTo).some(Boolean)) linksTo[all[1] ?? all[0]] = true;
    const status: BacklinkGapRow["status"] = linksTo[all[0]] ? "shared" : "missing";
    out.push({ domain: d, authority: rint(r, 10, 95), category: pick(r, CATEGORIES), linksTo, status });
  }
  return out.sort((a, b) => b.authority - a.authority);
}

// --- Position tracking -------------------------------------------------------

export interface TrackedKeyword {
  keyword: string;
  volume: number;
  current: number;
  previous: number;
  best: number;
  history: { label: string; value: number }[];
  url: string;
  features: string[];
}

export function positionTracking(domain: string, keywords: string[]): { rows: TrackedKeyword[]; visibility: number; visibilityTrend: { label: string; value: number }[] } {
  const d = cleanDomain(domain) || "example.com";
  const days = lastDays(30);
  const rows = keywords.filter(Boolean).map((keyword) => {
    const r = seeded("track:" + d + ":" + keyword);
    let pos = rint(r, 3, 60);
    const history = days.map((label) => {
      pos = Math.max(1, Math.min(100, pos + rint(r, -3, 3)));
      return { label, value: pos };
    });
    const current = history[history.length - 1].value;
    const previous = history[history.length - 8]?.value ?? current;
    return {
      keyword,
      volume: keywordOverview(keyword).volume,
      current,
      previous,
      best: Math.min(...history.map((h) => h.value)),
      history,
      url: `https://${d}/${keyword.replace(/\s+/g, "-")}`,
      features: keywordOverview(keyword).features,
    };
  });
  const visibility = rows.length
    ? Math.round(
        (rows.reduce((s, k) => s + Math.max(0, 101 - k.current), 0) / (rows.length * 100)) * 100
      )
    : 0;
  const vr = seeded("vis:" + d);
  const visibilityTrend = lastDays(30).map((label) => ({ label, value: Math.max(1, Math.min(100, visibility + rint(vr, -6, 6))) }));
  return { rows, visibility, visibilityTrend };
}

export function lastDays(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    out.push(`${d.getMonth() + 1}/${d.getDate()}`);
  }
  return out;
}

// --- SERP Sensor (volatility) ------------------------------------------------

export interface SensorCategory {
  category: string;
  score: number; // 0-10
  history: { label: string; value: number }[];
}

const SENSOR_CATEGORIES = ["Overall", "Arts & Entertainment", "Autos & Vehicles", "Beauty & Fitness", "Business & Industrial", "Computers & Electronics", "Finance", "Food & Drink", "Health", "Hobbies", "Jobs & Education", "Law & Government", "News", "Real Estate", "Shopping", "Sports", "Travel"];

export function serpSensor(): { categories: SensorCategory[]; volatility: number; level: string } {
  // Seed by ISO week so it's stable within a day but "moves" over time.
  const now = new Date();
  const daySeed = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const categories = SENSOR_CATEGORIES.map((category) => {
    const r = seeded("sensor:" + daySeed + ":" + category);
    const history = lastDays(14).map((label) => ({ label, value: Number((2 + r() * 7).toFixed(1)) }));
    return { category, score: history[history.length - 1].value, history };
  });
  const volatility = categories[0].score;
  const level = volatility > 8 ? "Very high" : volatility > 6 ? "High" : volatility > 4 ? "Normal" : "Low";
  return { categories, volatility, level };
}

// --- Topic research ----------------------------------------------------------

export interface TopicCard {
  title: string;
  volume: number;
  difficulty: number;
  headlines: string[];
  questions: string[];
}

export function topicResearch(topic: string): { cards: TopicCard[]; topic: string } {
  const t = topic.trim() || "content marketing";
  const r = seeded("topic:" + t);
  const subs = ["strategy", "tools", "examples", "for beginners", "trends", "mistakes", "checklist", "case study", "vs alternatives", "best practices", "templates", "metrics"];
  const cards = subs.slice(0, 9).map((sub) => {
    const title = `${t} ${sub}`;
    const volume = Math.round(rint(r, 100, 20000) / 10) * 10;
    return {
      title,
      volume,
      difficulty: difficultyFrom(r, volume),
      headlines: [
        `10 ${t} ${sub} that actually work in 2026`,
        `The complete guide to ${t} ${sub}`,
        `How we improved ${t} using ${sub}`,
      ],
      questions: [
        `What is ${t} ${sub}?`,
        `How to get started with ${t} ${sub}?`,
        `Why does ${t} ${sub} matter?`,
      ],
    };
  });
  return { cards, topic: t };
}

// --- SEO Writing Assistant ---------------------------------------------------

export interface WritingScore {
  overall: number;
  readability: number;
  seo: number;
  tone: string;
  wordCount: number;
  readingTimeMin: number;
  targetKeyword: string;
  keywordCount: number;
  keywordDensity: number;
  recommendedWords: number;
  recommendedKeywords: string[];
  checks: { label: string; ok: boolean; hint: string }[];
}

const SYLLABLE = (w: string) => Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length);

export function analyzeWriting(text: string, target: string): WritingScore {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const sentences = Math.max(1, (text.match(/[.!?]+/g) || []).length);
  const syllables = words.reduce((s, w) => s + SYLLABLE(w), 0);
  // Flesch reading ease
  const flesch = wordCount
    ? 206.835 - 1.015 * (wordCount / sentences) - 84.6 * (syllables / Math.max(1, wordCount))
    : 0;
  const readability = Math.max(0, Math.min(100, Math.round(flesch)));

  const targetKw = target.trim().toLowerCase();
  const lower = text.toLowerCase();
  const keywordCount = targetKw
    ? (lower.match(new RegExp(`\\b${targetKw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g")) || []).length
    : 0;
  const keywordDensity = wordCount ? Number(((keywordCount / wordCount) * 100).toFixed(2)) : 0;

  const recommendedWords = 900;
  const seoChecks = [
    { label: "Content length ≥ 300 words", ok: wordCount >= 300, hint: `You have ${wordCount} words.` },
    { label: "Target keyword present", ok: keywordCount > 0, hint: targetKw ? `Found ${keywordCount}×.` : "Set a target keyword." },
    { label: "Keyword density 0.5–2.5%", ok: keywordDensity >= 0.5 && keywordDensity <= 2.5, hint: `Density is ${keywordDensity}%.` },
    { label: "Readable (Flesch ≥ 50)", ok: readability >= 50, hint: `Score ${readability}.` },
    { label: "Uses short sentences", ok: wordCount / sentences <= 22, hint: `Avg ${Math.round(wordCount / sentences)} words/sentence.` },
  ];
  const seo = Math.round((seoChecks.filter((c) => c.ok).length / seoChecks.length) * 100);
  const overall = Math.round((seo + readability) / 2);

  const r = seeded("writing:" + targetKw);
  return {
    overall,
    readability,
    seo,
    tone: readability > 70 ? "Casual" : readability > 50 ? "Neutral" : "Formal",
    wordCount,
    readingTimeMin: Math.max(1, Math.round(wordCount / 200)),
    targetKeyword: targetKw,
    keywordCount,
    keywordDensity,
    recommendedWords,
    recommendedKeywords: targetKw ? keywordIdeas(targetKw, 8).map((k) => k.keyword) : [],
    checks: seoChecks,
  };
}

// --- Link building opportunities --------------------------------------------

export interface LinkProspect {
  domain: string;
  authority: number;
  type: string;
  contactEmail: string;
  matchScore: number;
  status: "new" | "in_progress" | "contacted" | "won" | "rejected";
}

export function linkProspects(input: string, n = 30): LinkProspect[] {
  const domain = cleanDomain(input) || "example.com";
  const r = seeded("prospects:" + domain);
  const types = ["Guest post", "Resource page", "Broken link", "Mention", "Competitor backlink", "Directory"];
  const out: LinkProspect[] = [];
  for (let i = 0; i < n; i++) {
    const d = `${pick(r, ["blog", "the", "daily", "hub", "world", "review"])}${rint(r, 1, 999)}.${pick(r, TLDS)}`;
    out.push({
      domain: d,
      authority: rint(r, 20, 92),
      type: pick(r, types),
      contactEmail: `editor@${d}`,
      matchScore: rint(r, 40, 99),
      status: "new",
    });
  }
  return out.sort((a, b) => b.matchScore - a.matchScore);
}

// --- Organic Traffic Insights (landing pages) -------------------------------

export interface LandingPage {
  url: string;
  sessions: number;
  users: number;
  newUsers: number;
  bounceRate: number;
  avgDurationSec: number;
  goals: number;
  keywords: number; // "(not provided)" recovered
}

export function trafficInsights(input: string, n = 20): { pages: LandingPage[]; notProvidedRecovered: number } {
  const domain = cleanDomain(input) || "example.com";
  const pages = topPages(domain, n);
  const r = seeded("oti:" + domain);
  const rows = pages.map((p) => {
    const sessions = Math.round(p.traffic * (0.9 + r() * 0.4));
    const users = Math.round(sessions * (0.7 + r() * 0.25));
    return {
      url: p.url,
      sessions,
      users,
      newUsers: Math.round(users * (0.4 + r() * 0.4)),
      bounceRate: rint(r, 25, 85),
      avgDurationSec: rint(r, 20, 320),
      goals: rint(r, 0, Math.max(1, Math.round(sessions * 0.05))),
      keywords: p.keywords,
    };
  });
  return { pages: rows, notProvidedRecovered: rint(r, 60, 95) };
}
