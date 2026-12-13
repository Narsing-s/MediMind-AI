import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { MembershipRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission, type HospitalRole } from "@/lib/permissions";
import { AuthenticationRequiredError, OrganizationAccessDeniedError, requireOrganizationMembership } from "@/lib/tenant";

export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
  if (error instanceof AuthenticationRequiredError) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (error instanceof OrganizationAccessDeniedError) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ error: "REQUEST_FAILED" }, { status: 400, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  try {
    const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
    const { membership } = await requireOrganizationMembership(organizationId);
    const role = membership.role as HospitalRole;
    const where = role === "PATIENT"
      ? { organizationId, userId: membership.userId }
      : hasPermission(role, "patient:read") ? { organizationId } : null;
    if (!where) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    const patients = await prisma.patient.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, medicalRecordNumber: true, fullName: true, createdAt: true }
    });
    return NextResponse.json({ patients }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie" } });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    const input = body as Record<string, unknown>;
    const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
    const { session, membership } = await requireOrganizationMembership(organizationId);
    const role = membership.role as HospitalRole;
    const isSelfRegistration = role === "PATIENT";
    if (!isSelfRegistration && !hasPermission(role, "patient:write")) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    const fullName = typeof input.fullName === "string" ? input.fullName.trim() : "";
    if (fullName.length < 2 || fullName.length > 100) return NextResponse.json({ error: "INVALID_NAME" }, { status: 400 });
    let dateOfBirth: Date | undefined;
    if (input.dateOfBirth !== undefined && input.dateOfBirth !== "") {
      if (typeof input.dateOfBirth !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth)) return NextResponse.json({ error: "INVALID_DATE_OF_BIRTH" }, { status: 400 });
      dateOfBirth = new Date(input.dateOfBirth + "T00:00:00.000Z");
      if (Number.isNaN(dateOfBirth.getTime()) || dateOfBirth.toISOString().slice(0, 10) !== input.dateOfBirth || dateOfBirth > new Date()) return NextResponse.json({ error: "INVALID_DATE_OF_BIRTH" }, { status: 400 });
    }
    const phone = typeof input.phone === "string" ? input.phone.trim() : "";
    if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) return NextResponse.json({ error: "INVALID_PHONE" }, { status: 400 });
    let linkedUserId: string | undefined;
    if (isSelfRegistration) linkedUserId = session.user.id;
    else if (typeof input.userId === "string" && input.userId) {
      const linkedMembership = await prisma.membership.findFirst({
        where: { organizationId, userId: input.userId, role: MembershipRole.PATIENT, status: "ACTIVE" },
        select: { userId: true }
      });
      if (!linkedMembership) return NextResponse.json({ error: "PATIENT_ACCOUNT_NOT_FOUND" }, { status: 400 });
      linkedUserId = linkedMembership.userId;
    }
    const patient = await prisma.$transaction(async (tx) => {
      const created = await tx.patient.create({
        data: {
          organizationId,
          createdByUserId: session.user.id,
          medicalRecordNumber: "MM-" + randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase(),
          fullName,
          ...(dateOfBirth ? { dateOfBirth } : {}),
          ...(phone ? { phone } : {}),
          ...(linkedUserId ? { userId: linkedUserId } : {})
        },
        select: { id: true, medicalRecordNumber: true, fullName: true, createdAt: true }
      });
      await tx.auditEvent.create({ data: { organizationId, actorUserId: session.user.id, action: "CREATE", resourceType: "PATIENT", resourceId: created.id } });
      return created;
    });
    return NextResponse.json({ patient }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return errorResponse(error); }
}
