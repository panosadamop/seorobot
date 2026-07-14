# SeoRobot — SEO & Digital Marketing Suite

A runnable build of the *Universal SEO & Digital Marketing SaaS Platform*
specification. It pairs a **real technical-SEO crawler/audit engine** with a
**Semrush-style suite** of competitive-research, keyword, content, link-building,
and rank tools.

Built with **Next.js 14 (App Router) + TypeScript**, **Prisma ORM on SQLite**,
**Tailwind CSS**, and **cheerio** for HTML parsing.

## Data: live vs. simulated

Some tools analyze **live pages** (they really fetch and parse URLs); the rest
run on a **deterministic simulation engine** (`src/lib/market/sim.ts`) because
this build has no live Search-Console / SERP / backlink provider. Simulated
values are stable per input (seeded PRNG) and every such screen carries a
**"Simulated data"** badge. Swapping in real provider adapters is the intended
next step.

| Live data | Simulated data |
|---|---|
| Site Audit, On Page SEO Checker, SEOquake, SEO Writing Assistant | Domain Overview, Organic Rankings, Top Pages, Compare Domains, Keyword Gap, Backlink Gap, Keyword Overview/Magic/Strategy, Position Tracking, Topic Research, Link Building, Referring Domains, Backlink Audit, Sensor, Semrush Rank, Organic Traffic Insights |

## Tools (grouped in the sidebar)

- **Overview** — Dashboard
- **Projects** — Site Audit · Position Tracking · On Page SEO Checker · Organic Traffic Insights
- **Competitive Research** — Domain Overview · Organic Rankings · Top Pages · Compare Domains · Keyword Gap · Backlink Gap
- **Keyword Research** — Keyword Overview · Keyword Magic Tool · Keyword Strategy Builder
- **Content** — SEO Writing Assistant · Topic Research
- **Link Building** — Link Building · Referring Domains · Backlink Audit
- **Toolbox** — Sensor · SEOquake · Semrush Rank

---

## What it does

1. **Add a website** with a start URL and a crawl-page budget.
2. **Crawl** the site — breadth-first over internal links, respecting the page
   budget, discovering `robots.txt` and XML sitemaps, and probing outbound links
   for breakage.
3. **Audit** every page against ~25 technical-SEO rules, plus site-wide rules.
4. **Score** overall health (0–100) and generate **prioritized recommendations**
   using the spec's model: `Priority = Impact × Confidence × Business Value ÷ Effort`.
5. **View results** in a dashboard with six tabs:
   - **Action Plan** — a step-by-step roadmap to higher rankings (quick wins →
     technical foundation → on-page content → target keywords → measure & iterate).
   - **Overview** — issues by severity and category.
   - **Recommendations** — prioritized, each expandable into a **full solution**
     (summary, numbered steps, a code example, and how to validate the fix).
   - **Keywords** — proposed keywords extracted from your own content, grouped
     into seed / long-tail / question, with estimated volume, difficulty, CPC,
     intent, and an opportunity score.
   - **Issues** — every finding, filterable by severity.
   - **Pages** — per-page metrics table.
6. **Export** the audit (issues + recommendations + keywords) as CSV or JSON.
7. **Full marketing report** — a self-contained, print-ready HTML document
   (`/api/crawls/[id]/report/full`) combining: an executive summary, every
   technical finding with a step-by-step solution + code, a keyword & content
   strategy (target keywords + topic clusters), an integrated **digital
   marketing strategy** (channel plan + 90-day roadmap), and a **social media
   strategy** (platform mix, content pillars, cadence, sample posts, KPIs). Open
   it in a tab, download it as `.html`, or "Save as PDF" from the browser. The
   strategy and social sections are generated from the site's own content
   themes.

### How keywords & solutions are generated

- **Keywords** are mined from the actual crawled text (titles weighted highest,
  then headings, then body), so proposals reflect what the site is really about.
  Seed terms come from top single words, long-tail from heading/title n-grams,
  and questions from templated head terms. Volume/difficulty/CPC are
  **deterministic estimates** (hash-derived) standing in for a search-data
  provider — they're labelled as estimates in the UI. Opportunity = estimated
  reward × intent value ÷ difficulty, so realistic quick wins rank highest.
- **Full solutions** (`src/lib/seo/fixGuides.ts`) are curated best-practice
  remediation guides per rule — steps, code, and a validation check. They
  improve ranking *potential*; the app never claims guaranteed rankings
  (spec §21.4 AI guardrails).

## Audit rules (mapped to spec §8–§10)

| Category | Rules |
|---|---|
| Crawlability §8.1 | fetch failures, 5xx, 404/410, broken links, missing robots.txt, missing sitemap |
| Indexability §8.2 | redirects, missing canonical, `noindex` directives |
| Metadata §8.4 | missing/short/long titles, missing/short/long descriptions, duplicate titles & descriptions, missing viewport, missing Open Graph |
| Structured data §8.5 | invalid JSON-LD, no structured data |
| Content §10.2 | missing/multiple H1, thin content, images missing alt text |
| Performance §9 | slow server response (TTFB proxy) |

---

## Running locally

```bash
npm install
npm run db:push      # create SQLite DB + generate Prisma client
npm run dev          # http://localhost:3000
```

Then open the app, add a website (e.g. `https://example.com`), and click
**Run new crawl**. The crawl runs in the background; the page auto-refreshes
until it completes, then links through to the audit dashboard.

### Useful scripts

- `npm run build` — production build (also runs type-checking)
- `npm run db:studio` — open Prisma Studio to inspect the database

---

## Architecture

```
src/
  app/
    page.tsx                       # website list + add form
    websites/[id]/page.tsx         # crawl history, run new crawl
    crawls/[id]/page.tsx           # audit dashboard (overview / recs / issues / pages)
    api/
      websites/…                   # CRUD + start crawl
      crawls/[id]/…                # crawl results + report export
      recommendations/[id]/…       # update recommendation status
  lib/
    crawler/
      crawler.ts                   # BFS orchestration, robots/sitemap discovery
      fetcher.ts                   # HTTP fetch + cheerio HTML parsing
      audit.ts                     # per-page + site-wide SEO rules
      recommendations.ts           # rule → prioritized recommendation
      scoring.ts                   # 0–100 health score
      types.ts
    crawlService.ts                # runs a crawl and persists to the DB
    prisma.ts
  components/ui.tsx                # ScoreGauge, badges, stat cards
prisma/schema.prisma               # data model (subset of spec §35)
```

### Data model (Prisma)

`Organization → Website → Crawl → { Page, Issue, Recommendation }`

A lightweight default `Organization` is created automatically — full
multi-tenancy (workspaces, brands, roles) is defined in the spec but out of
scope for this build.

---

## Notes & scope boundaries

- **Crawl execution** is fire-and-forget inside the Next.js process. In
  production this would be dispatched to a worker queue with a Chromium/Playwright
  pool for JS rendering (spec §32, §6.3). This build fetches static HTML only.
- **Scoring** is a transparent heuristic tuned for demonstration, not a
  proprietary black-box metric (aligned with the spec's transparency principle).
- Integrations, keyword/rank tracking, backlinks, social, ads, billing, and
  auth are intentionally not implemented in this MVP-core build.
