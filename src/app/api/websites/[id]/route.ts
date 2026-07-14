import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const website = await prisma.website.findUnique({
    where: { id: params.id },
    include: {
      crawls: { orderBy: { startedAt: "desc" } },
    },
  });
  if (!website) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ website });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await prisma.website.delete({ where: { id: params.id } }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
