import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  url: z.string().url(),
  maxPages: z.number().int().min(1).max(200).optional(),
});

export async function GET() {
  const websites = await prisma.website.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      crawls: {
        orderBy: { startedAt: "desc" },
        take: 1,
      },
    },
  });
  return NextResponse.json({ websites });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Ensure a default organization exists (lightweight multi-tenancy).
  let org = await prisma.organization.findFirst();
  if (!org) org = await prisma.organization.create({ data: { name: "Default Organization" } });

  const { name, url, maxPages } = parsed.data;
  const normalizedUrl = new URL(url).toString();

  const website = await prisma.website.create({
    data: {
      organizationId: org.id,
      name,
      url: normalizedUrl,
      maxPages: maxPages ?? 30,
    },
  });

  return NextResponse.json({ website }, { status: 201 });
}
