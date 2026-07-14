import { prisma } from "./prisma";
import { runCrawl } from "./crawler/crawler";
import { auditPage, auditSite } from "./crawler/audit";
import { generateRecommendations } from "./crawler/recommendations";
import { computeScore } from "./crawler/scoring";
import { proposeKeywords } from "./seo/keywords";
import type { Finding } from "./crawler/types";

/**
 * Execute a crawl for a website and persist pages, issues, and recommendations.
 * Runs asynchronously (fire-and-forget from the API route); updates the Crawl
 * row's status as it progresses.
 */
export async function executeCrawl(crawlId: string, startUrl: string, maxPages: number) {
  await prisma.crawl.update({
    where: { id: crawlId },
    data: { status: "RUNNING" },
  });

  try {
    const { pages, context } = await runCrawl({ startUrl, maxPages });

    // Persist pages and collect their DB ids, keyed by URL.
    const pageIdByUrl = new Map<string, string>();
    for (const p of pages) {
      const created = await prisma.page.create({
        data: {
          crawlId,
          url: p.url,
          statusCode: p.statusCode,
          contentType: p.contentType,
          depth: p.depth,
          responseMs: p.responseMs,
          redirectedTo: p.redirectedTo,
          title: p.title,
          titleLength: p.titleLength,
          metaDescription: p.metaDescription,
          metaDescLength: p.metaDescLength,
          canonical: p.canonical,
          metaRobots: p.metaRobots,
          h1Count: p.h1Count,
          h2Count: p.h2Count,
          wordCount: p.wordCount,
          imagesTotal: p.imagesTotal,
          imagesNoAlt: p.imagesNoAlt,
          internalLinks: p.internalLinks,
          externalLinks: p.externalLinks,
          hasViewport: p.hasViewport,
          hasOpenGraph: p.hasOpenGraph,
          hasStructuredData: p.hasStructuredData,
          structuredDataTypes: p.structuredDataTypes.join(","),
        },
      });
      pageIdByUrl.set(p.url, created.id);
    }

    // Run audit rules.
    const pageFindings: Finding[] = pages.flatMap((p) => auditPage(p));
    const siteFindings: Finding[] = auditSite(pages, context);
    const allFindings = [...pageFindings, ...siteFindings];

    // Persist issues.
    for (const f of allFindings) {
      await prisma.issue.create({
        data: {
          crawlId,
          pageId: f.pageUrl ? pageIdByUrl.get(f.pageUrl) ?? null : null,
          ruleId: f.ruleId,
          category: f.category,
          severity: f.severity,
          title: f.title,
          detail: f.detail,
          pageUrl: f.pageUrl ?? null,
        },
      });
    }

    // Recommendations.
    const recs = generateRecommendations(allFindings);
    for (const r of recs) {
      await prisma.recommendation.create({
        data: {
          crawlId,
          ruleId: r.ruleId,
          title: r.title,
          description: r.description,
          category: r.category,
          severity: r.severity,
          affectedPages: r.affectedPages,
          impact: r.impact,
          confidence: r.confidence,
          businessValue: r.businessValue,
          effort: r.effort,
          priority: r.priority,
          recommendedFix: r.recommendedFix,
        },
      });
    }

    // Keyword proposals grounded in crawled content (spec §11.1).
    const keywords = proposeKeywords(pages);
    for (const k of keywords) {
      await prisma.keyword.create({
        data: {
          crawlId,
          term: k.term,
          type: k.type,
          intent: k.intent,
          volume: k.volume,
          difficulty: k.difficulty,
          cpc: k.cpc,
          competition: k.competition,
          opportunity: k.opportunity,
          sourceUrl: k.sourceUrl,
        },
      });
    }

    const score = computeScore(allFindings, pages.length);

    await prisma.crawl.update({
      where: { id: crawlId },
      data: {
        status: "COMPLETED",
        finishedAt: new Date(),
        pagesCrawled: pages.length,
        score,
        robotsTxt: context.robotsTxt,
        sitemapFound: context.sitemapFound,
        sitemapUrls: context.sitemapUrls,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Crawl failed";
    await prisma.crawl.update({
      where: { id: crawlId },
      data: { status: "FAILED", finishedAt: new Date(), error: message },
    });
  }
}
