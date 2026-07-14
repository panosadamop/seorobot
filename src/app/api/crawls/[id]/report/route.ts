import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Export a crawl report. ?format=csv returns an issues CSV; default is JSON.
 * (Spec §26 reports — CSV/JSON supported here; PDF/XLSX are out of scope.)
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

  const format = req.nextUrl.searchParams.get("format") ?? "json";

  if (format === "csv") {
    const rows = [["severity", "category", "rule", "title", "pageUrl", "detail"]];
    for (const i of crawl.issues) {
      rows.push([i.severity, i.category, i.ruleId, i.title, i.pageUrl ?? "", i.detail]);
    }
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="seo-audit-${crawl.id}.csv"`,
      },
    });
  }

  const report = {
    website: { name: crawl.website.name, url: crawl.website.url },
    crawl: {
      id: crawl.id,
      startedAt: crawl.startedAt,
      finishedAt: crawl.finishedAt,
      pagesCrawled: crawl.pagesCrawled,
      score: crawl.score,
      sitemapFound: crawl.sitemapFound,
      sitemapUrls: crawl.sitemapUrls,
    },
    issues: crawl.issues,
    recommendations: crawl.recommendations,
    keywords: crawl.keywords,
  };
  return new NextResponse(JSON.stringify(report, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="seo-audit-${crawl.id}.json"`,
    },
  });
}
