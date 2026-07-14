// Detailed remediation guides per rule (spec §10.3, §21.2 "recommended
// implementation" + "validation method"). Each guide gives concrete steps, an
// optional code example, and how to verify the fix. These are best-practice
// solutions — they improve ranking potential but do not guarantee rankings
// (spec §21.4 AI guardrails).

export interface FixGuide {
  summary: string;
  steps: string[];
  example?: { language: string; code: string };
  validation: string;
  learnMore?: string;
}

export const FIX_GUIDES: Record<string, FixGuide> = {
  "missing-title": {
    summary: "The <title> is the single strongest on-page ranking signal and the clickable headline in search results.",
    steps: [
      "Add one unique <title> per page inside <head>.",
      "Put the primary keyword near the front, followed by a benefit or qualifier.",
      "Keep it 20–60 characters so it isn't truncated in the SERP.",
      "For templated pages (products, blog), interpolate a page-specific value.",
    ],
    example: {
      language: "html",
      code: `<head>\n  <title>Ergonomic Office Chair — Free Shipping | Acme</title>\n</head>`,
    },
    validation: "Re-crawl and confirm titleLength is between 20 and 60 and each title is unique.",
    learnMore: "https://developers.google.com/search/docs/appearance/title-link",
  },
  "short-title": {
    summary: "A very short title wastes SERP real estate and usually lacks supporting keywords.",
    steps: [
      "Expand toward 50–60 characters with a modifier (location, benefit, brand).",
      "Include a secondary keyword or intent word (e.g. 'best', 'guide', city name).",
    ],
    example: { language: "html", code: `<title>Running Shoes</title>\n<!-- becomes -->\n<title>Men's Running Shoes — Lightweight & Cushioned | Acme</title>` },
    validation: "Re-crawl; titleLength should land in the 20–60 range.",
  },
  "long-title": {
    summary: "Titles over ~60 characters get truncated, hiding the tail of your message.",
    steps: ["Move the most important keywords to the front.", "Trim filler words and secondary brand mentions."],
    validation: "Re-crawl; titleLength should be ≤ 60.",
  },
  "duplicate-title": {
    summary: "Duplicate titles create keyword cannibalization and confuse which page should rank.",
    steps: [
      "Give every indexable page a distinct title.",
      "In templates, interpolate the record's unique field (product name, article title, category).",
      "If two pages truly overlap, consolidate them and redirect one.",
    ],
    example: { language: "tsx", code: `export function generateMetadata({ params }) {\n  const post = getPost(params.slug);\n  return { title: \`\${post.title} | Acme Blog\` };\n}` },
    validation: "Re-crawl and confirm the duplicate-title issue no longer appears.",
  },
  "missing-description": {
    summary: "Meta descriptions don't directly rank pages but strongly influence click-through rate from search.",
    steps: [
      "Write a unique 70–160 character summary for each page.",
      "Lead with the value proposition and include the primary keyword naturally.",
      "Add a call to action ('Compare plans', 'Read the guide').",
    ],
    example: { language: "html", code: `<meta name="description" content="Compare our 3 pricing plans and find the right fit. Start a free 14-day trial — no credit card required.">` },
    validation: "Re-crawl; metaDescLength should be 70–160 and unique per page.",
  },
  "short-description": {
    summary: "Short descriptions leave click-through potential on the table.",
    steps: ["Expand toward 120–160 characters.", "Add a differentiator and a call to action."],
    validation: "Re-crawl; metaDescLength should be 120–160.",
  },
  "long-description": {
    summary: "Descriptions over ~160 characters are truncated with an ellipsis.",
    steps: ["Tighten to the essential message and CTA within 160 characters."],
    validation: "Re-crawl; metaDescLength should be ≤ 160.",
  },
  "duplicate-description": {
    summary: "Duplicate descriptions are usually a sign of unconfigured templates.",
    steps: ["Generate descriptions from page-specific fields.", "Fall back to an excerpt of the page's own content, not a global default."],
    validation: "Re-crawl and confirm descriptions are unique.",
  },
  "missing-canonical": {
    summary: "Canonical tags consolidate ranking signals when the same content is reachable via multiple URLs (params, trailing slashes, http/https).",
    steps: [
      "Add a self-referencing rel=canonical to every indexable page.",
      "Point parameterized/duplicate URLs at the clean canonical URL.",
      "Use absolute URLs and keep them consistent with your sitemap.",
    ],
    example: { language: "html", code: `<link rel="canonical" href="https://example.com/products/chair" />` },
    validation: "Re-crawl; each page should report a canonical, and canonicals should not point to redirects or errors.",
    learnMore: "https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls",
  },
  "missing-viewport": {
    summary: "Without a viewport meta tag, mobile browsers render at desktop width — a direct mobile-usability and ranking problem.",
    steps: ["Add the responsive viewport meta tag to every page's <head>."],
    example: { language: "html", code: `<meta name="viewport" content="width=device-width, initial-scale=1" />` },
    validation: "Re-crawl (hasViewport = true) and check mobile rendering in dev tools.",
  },
  "missing-open-graph": {
    summary: "Open Graph tags control how links look when shared on social platforms, driving referral clicks.",
    steps: ["Add og:title, og:description, og:image, og:url, og:type.", "Use a 1200×630 image for the best preview."],
    example: { language: "html", code: `<meta property="og:title" content="Ergonomic Office Chair" />\n<meta property="og:description" content="Support your back for less." />\n<meta property="og:image" content="https://example.com/og/chair.jpg" />\n<meta property="og:url" content="https://example.com/products/chair" />` },
    validation: "Re-crawl (hasOpenGraph = true); test with a social-card debugger.",
  },
  "noindex": {
    summary: "A noindex directive removes the page from search entirely. Sometimes intended (thank-you pages), often accidental.",
    steps: [
      "Confirm whether the page should rank.",
      "If it should, remove the noindex from the meta robots tag and/or X-Robots-Tag header.",
      "Watch for a staging noindex leaking to production.",
    ],
    example: { language: "html", code: `<!-- remove this if the page should rank -->\n<meta name="robots" content="noindex, nofollow" />` },
    validation: "Re-crawl; the noindex issue should clear for pages that should be indexed.",
  },
  "missing-h1": {
    summary: "The H1 states the page's main topic to users and search engines.",
    steps: ["Add exactly one H1 describing the page.", "Include the primary keyword naturally.", "Keep H2/H3 as a logical outline beneath it."],
    example: { language: "html", code: `<h1>Ergonomic Office Chairs</h1>` },
    validation: "Re-crawl; h1Count should equal 1.",
  },
  "multiple-h1": {
    summary: "Multiple H1s dilute the topical signal and often indicate a heading-hierarchy problem.",
    steps: ["Keep a single H1.", "Demote the extras to H2/H3 to form a proper outline."],
    validation: "Re-crawl; h1Count should equal 1.",
  },
  "thin-content": {
    summary: "Thin pages struggle to rank and can drag down overall site quality signals.",
    steps: [
      "Expand with genuinely useful detail: specs, FAQs, examples, comparisons.",
      "Answer the questions searchers actually ask about the topic.",
      "If the page can't be made substantial, consolidate it into a stronger page and redirect.",
    ],
    validation: "Re-crawl; wordCount should exceed 250 (ideally much more for competitive topics).",
  },
  "images-missing-alt": {
    summary: "Alt text is required for accessibility and lets images rank in image search.",
    steps: ["Add descriptive alt attributes conveying what each image shows.", "Leave alt empty (alt=\"\") only for purely decorative images."],
    example: { language: "html", code: `<img src="/chair.jpg" alt="Black ergonomic office chair with lumbar support" />` },
    validation: "Re-crawl; imagesNoAlt should be 0.",
  },
  "invalid-jsonld": {
    summary: "Broken JSON-LD means you get no rich-result eligibility from it.",
    steps: ["Fix the JSON syntax error.", "Validate the structure against schema.org and the Rich Results test."],
    validation: "Re-crawl; the invalid-jsonld issue should clear.",
    learnMore: "https://search.google.com/test/rich-results",
  },
  "no-structured-data": {
    summary: "Structured data unlocks rich results (stars, FAQs, breadcrumbs) that boost click-through.",
    steps: [
      "Pick schema types matching the page (Product, Article, FAQPage, BreadcrumbList…).",
      "Add valid JSON-LD in <head>.",
      "Keep structured values consistent with the visible content.",
    ],
    example: { language: "html", code: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Product",\n  "name": "Ergonomic Office Chair",\n  "offers": { "@type": "Offer", "price": "199.00", "priceCurrency": "USD" }\n}\n</script>` },
    validation: "Re-crawl (hasStructuredData = true); confirm eligibility in the Rich Results test.",
    learnMore: "https://developers.google.com/search/docs/appearance/structured-data",
  },
  "slow-response": {
    summary: "Slow server response (TTFB) hurts Core Web Vitals and crawl efficiency.",
    steps: [
      "Add full-page or fragment caching for cacheable routes.",
      "Put a CDN in front of static and cacheable content.",
      "Profile and optimize slow database queries; add indexes.",
      "Enable HTTP compression (gzip/brotli).",
    ],
    validation: "Re-crawl; responseMs should drop below ~1200ms. Confirm TTFB in field data.",
  },
  "broken-link": {
    summary: "Broken links waste crawl budget, leak authority, and frustrate users.",
    steps: ["Update the link to the correct URL.", "If the target moved, 301-redirect the old URL.", "If it's gone for good, remove the link."],
    validation: "Re-crawl; the broken-link issue should clear.",
  },
  "not-found": {
    summary: "A linked 404 means users and crawlers hit a dead end.",
    steps: ["Restore the content, or 301-redirect the URL to the best alternative.", "Fix the internal links pointing at it."],
    validation: "Re-crawl; the URL should return 200 or be removed from internal links.",
  },
  "server-error": {
    summary: "5xx errors block indexing and signal an unhealthy site.",
    steps: ["Check server/application logs for the failing route.", "Fix the underlying error and add monitoring/alerting."],
    validation: "Re-crawl; affected URLs should return 200.",
  },
  "fetch-failed": {
    summary: "Pages that time out or refuse connections can't be crawled or indexed.",
    steps: ["Verify the URL is reachable and responds within a reasonable timeout.", "Check firewall/bot rules aren't blocking crawlers."],
    validation: "Re-crawl; the page should return a valid status.",
  },
  "missing-robots": {
    summary: "A robots.txt lets you guide crawlers and advertise your sitemap.",
    steps: ["Add /robots.txt.", "Reference your sitemap.", "Only disallow paths you truly want excluded."],
    example: { language: "text", code: `User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml` },
    validation: "Re-crawl; robots.txt should be found.",
  },
  "missing-sitemap": {
    summary: "An XML sitemap helps search engines discover and prioritize your indexable URLs.",
    steps: [
      "Generate a sitemap.xml listing canonical, indexable URLs with lastmod dates.",
      "Reference it from robots.txt and submit it in Search Console.",
      "Regenerate it automatically when content changes.",
    ],
    example: { language: "xml", code: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://example.com/</loc><lastmod>2026-07-13</lastmod></url>\n</urlset>` },
    validation: "Re-crawl; sitemap should be found and its URL count should look right.",
  },
  "redirect": {
    summary: "Redirects are fine when intentional, but chains and internal links to redirects waste crawl budget.",
    steps: ["Link directly to final URLs.", "Collapse redirect chains to a single hop.", "Use 301 for permanent moves, 302 only for temporary ones."],
    validation: "Re-crawl; internal links should resolve to 200 directly.",
  },
};

export function getFixGuide(ruleId: string): FixGuide | null {
  return FIX_GUIDES[ruleId] ?? null;
}
