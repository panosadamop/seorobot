import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchUrl, parseHtml } from "@/lib/crawler/fetcher";
import { auditPage } from "@/lib/crawler/audit";

const schema = z.object({ url: z.string().url() });

/**
 * Fetch and analyze a single live URL. Powers the On-Page SEO Checker and
 * SEOquake tools — this is REAL data, not simulated.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid absolute URL." }, { status: 400 });
  }

  const url = parsed.data.url;
  let origin: string;
  try {
    origin = new URL(url).origin;
  } catch {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }

  const fetched = await fetchUrl(url);
  if (fetched.status === 0) {
    return NextResponse.json({ error: `Could not fetch the page (${fetched.body.replace("__ERROR__:", "")}).` }, { status: 502 });
  }

  const page = parseHtml(url, origin, fetched, 0);
  const findings = auditPage(page);

  // Strip the heavy transient content sample before returning.
  const { contentSample, outboundLinks, ...rest } = page;
  void contentSample;

  return NextResponse.json({
    page: rest,
    findings,
    linkStats: {
      internal: page.internalLinks,
      external: page.externalLinks,
      total: outboundLinks.length,
    },
  });
}
