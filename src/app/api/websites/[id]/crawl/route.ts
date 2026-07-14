import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeCrawl } from "@/lib/crawlService";

/** Start a new crawl for a website. Runs asynchronously; returns the crawl id. */
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const website = await prisma.website.findUnique({ where: { id: params.id } });
  if (!website) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const crawl = await prisma.crawl.create({
    data: { websiteId: website.id, status: "QUEUED" },
  });

  // Fire-and-forget: run the crawl in the background. In production this would
  // be dispatched to a worker queue (spec §32 Scheduler + crawl workers).
  void executeCrawl(crawl.id, website.url, website.maxPages);

  return NextResponse.json({ crawl }, { status: 202 });
}
