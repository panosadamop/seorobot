import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { renderReportHTML } from "@/lib/report/fullReport";

/**
 * Full marketing report as a self-contained HTML document.
 * - Default: served inline (viewable in a tab, printable to PDF).
 * - ?download=1: served as an .html file attachment.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const crawl = await prisma.crawl.findUnique({
    where: { id: params.id },
    include: {
      website: true,
      issues: true,
      recommendations: { orderBy: { priority: "desc" } },
      keywords: { orderBy: { opportunity: "desc" } },
    },
  });
  if (!crawl) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const html = renderReportHTML({
    website: { name: crawl.website.name, url: crawl.website.url },
    score: crawl.score,
    pagesCrawled: crawl.pagesCrawled,
    sitemapFound: crawl.sitemapFound,
    sitemapUrls: crawl.sitemapUrls,
    startedAt: crawl.startedAt,
    issues: crawl.issues,
    recommendations: crawl.recommendations,
    keywords: crawl.keywords,
  });

  const download = req.nextUrl.searchParams.get("download") === "1";
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  if (download) {
    const safe = crawl.website.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    headers["Content-Disposition"] = `attachment; filename="marketing-report-${safe}-${crawl.id}.html"`;
  }
  return new NextResponse(html, { headers });
}
