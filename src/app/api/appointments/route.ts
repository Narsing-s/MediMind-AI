import { NextRequest, NextResponse } from "next/server";
import { AppointmentStatus, MembershipRole, VisitType } from "@prisma/client";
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
      ? { organizationId, patient: { userId: membership.userId } }
      : hasPermission(role, "appointment:read") ? { organizationId } : null;
    if (!where) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: "asc" },
      take: 100,
      select: {
        id: true, scheduledAt: true, visitType: true, status: true,
        patient: { select: { id: true, fullName: true, medicalRecordNumber: true } },
        provider: { select: { id: true, name: true } }
      }
    });
    return NextResponse.json({ appointments }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie" } });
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
    const isPatient = role === "PATIENT";
    if (!isPatient && !hasPermission(role, "appointment:write")) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    const patientId = typeof input.patientId === "string" ? input.patientId : "";
    const patient = await prisma.patient.findFirst({
      where: { id: patientId, organizationId, ...(isPatient ? { userId: session.user.id } : {}) },
      select: { id: true }
    });
    if (!patient) return NextResponse.json({ error: "PATIENT_NOT_FOUND" }, { status: 404 });
    const scheduledAt = typeof input.scheduledAt === "string" ? new Date(input.scheduledAt) : new Date(NaN);
    const now = Date.now();
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() < now + 60 * 60 * 1000 || scheduledAt.getTime() > now + 365 * 24 * 60 * 60 * 1000) {
      return NextResponse.json({ error: "APPOINTMENT_MUST_BE_1_HOUR_TO_1_YEAR_AHEAD" }, { status: 400 });
    }
    const visitType = typeof input.visitType === "string" ? input.visitType : "";
    if (!(Object.values(VisitType) as string[]).includes(visitType)) return NextResponse.json({ error: "INVALID_VISIT_TYPE" }, { status: 400 });
    const providerUserId = typeof input.providerUserId === "string" && input.providerUserId ? input.providerUserId : undefined;
    if (providerUserId) {
      const provider = await prisma.membership.findFirst({
        where: { organizationId, userId: providerUserId, role: MembershipRole.DOCTOR, status: "ACTIVE" },
        select: { userId: true }
      });
      if (!provider) return NextResponse.json({ error: "PROVIDER_NOT_FOUND" }, { status: 400 });
      const conflict = await prisma.appointment.findFirst({
        where: { organizationId, providerUserId, scheduledAt, status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED] } },
        select: { id: true }
      });
      if (conflict) return NextResponse.json({ error: "PROVIDER_SLOT_UNAVAILABLE" }, { status: 409 });
    }
    const appointment = await prisma.$transaction(async (tx) => {
      const created = await tx.appointment.create({
        data: {
          organizationId, patientId, createdByUserId: session.user.id,
          scheduledAt, visitType: visitType as VisitType,
          status: isPatient ? AppointmentStatus.REQUESTED : AppointmentStatus.CONFIRMED,
          ...(providerUserId ? { providerUserId } : {})
        },
        select: { id: true, scheduledAt: true, visitType: true, status: true, patient: { select: { id: true, fullName: true } } }
      });
      await tx.auditEvent.create({ data: { organizationId, actorUserId: session.user.id, action: "CREATE", resourceType: "APPOINTMENT", resourceId: created.id } });
      return created;
    });
    return NextResponse.json({ appointment }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return errorResponse(error); }
}
