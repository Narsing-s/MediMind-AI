import { NextRequest, NextResponse } from "next/server";
import { MembershipRole } from "@prisma/client";
import { requireOrganizationMembership, AuthenticationRequiredError, OrganizationAccessDeniedError } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
    await requireOrganizationMembership(organizationId);
    const providers = await (await import("@/lib/prisma")).prisma.membership.findMany({
      where: { organizationId, role: MembershipRole.DOCTOR, status: "ACTIVE" },
      orderBy: { user: { name: "asc" } },
      select: { user: { select: { id: true, name: true } } }
    });
    return NextResponse.json({ providers: providers.map(item => item.user) }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie" } });
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    if (error instanceof OrganizationAccessDeniedError) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    return NextResponse.json({ error: "REQUEST_FAILED" }, { status: 400 });
  }
}
