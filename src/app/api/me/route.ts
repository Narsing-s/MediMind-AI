import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const memberships = await prisma.membership.findMany({
    where: { userId: session.user.id, status: "ACTIVE" },
    select: {
      role: true,
      organization: { select: { id: true, name: true, slug: true } }
    }
  });

  return NextResponse.json({
    user: { id: session.user.id, name: session.user.name, email: session.user.email },
    organizations: memberships.map((item) => ({ ...item.organization, role: item.role }))
  }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie" } });
}
