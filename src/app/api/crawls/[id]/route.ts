import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Fetch a crawl with its full results (pages, issues, recommendations). */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const crawl = await prisma.crawl.findUnique({
    where: { id: params.id },
    include: {
      website: true,
      pages: { orderBy: { depth: "asc" } },
      issues: true,
      recommendations: { orderBy: { priority: "desc" } },
      keywords: { orderBy: { opportunity: "desc" } },
    },
  });
  if (!crawl) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Aggregate issue counts by severity and category for the dashboard.
  const bySeverity: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  for (const i of crawl.issues) {
    bySeverity[i.severity] = (bySeverity[i.severity] ?? 0) + 1;
    byCategory[i.category] = (byCategory[i.category] ?? 0) + 1;
  }

  return NextResponse.json({ crawl, summary: { bySeverity, byCategory } });
}
