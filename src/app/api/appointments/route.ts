import { NextRequest, NextResponse } from "next/server";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { recordAuditEvent } from "@/lib/audit";
import { encryptOpaquePayload } from "@/lib/patient-encryption";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function disabled() {
  return NextResponse.json({ error: "Synthetic appointment workflows are disabled. Real patient scheduling is not supported by this release." }, { status: 404 });
}

export async function GET(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  try {
    const { membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || membership.role === "PATIENT" || !hasPermission(membership.role, "appointment:read")) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const rows = await withTenantDatabase(organizationId, (tx) => tx.appointment.findMany({
      where: { organizationId },
      orderBy: { startsAt: "asc" },
      take: 100,
      select: { id: true, patientId: true, startsAt: true, status: true }
    }));
    await recordAuditEvent({ membership, action: "READ", resourceType: "APPOINTMENT", correlationId: request.headers.get("x-correlation-id") ?? undefined });
    return NextResponse.json({ appointments: rows.map((row) => ({ ...row, startsAt: row.startsAt.toISOString() })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load appointments or organization access denied." }, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid appointment payload." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
  const patientId = typeof input.patientId === "string" ? input.patientId : "";
  const startsAt = typeof input.startsAt === "string" ? new Date(input.startsAt) : new Date(Number.NaN);
  if (input.synthetic !== true || !patientId || patientId.length > 128 || Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now() + 5 * 60 * 1000 || startsAt.getTime() > Date.now() + 365 * 24 * 60 * 60 * 1000) {
    return NextResponse.json({ error: "Only synthetic appointments between 5 minutes and 1 year in the future are accepted." }, { status: 400 });
  }
  try {
    const { session, membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || !hasPermission(membership.role, "appointment:write") || membership.role === "PATIENT") {
      return NextResponse.json({ error: "Staff authorization required." }, { status: 403 });
    }
    const created = await withTenantDatabase(organizationId, async (tx) => {
      const patient = await tx.patient.findFirst({ where: { id: patientId, organizationId }, select: { id: true } });
      if (!patient) throw new Error("Patient not found in this hospital.");
      return tx.appointment.create({
        data: {
          organizationId,
          patientId,
          startsAt,
          detailsCiphertext: encryptOpaquePayload({ kind: "SYNTHETIC_APPOINTMENT", note: "No clinical notes" }),
          createdByUserId: session.user.id
        },
        select: { id: true, patientId: true, startsAt: true, status: true }
      });
    });
    await recordAuditEvent({ membership, action: "CREATE", resourceType: "APPOINTMENT", resourceId: created.id, correlationId: request.headers.get("x-correlation-id") ?? undefined });
    return NextResponse.json({ appointment: { ...created, startsAt: created.startsAt.toISOString() } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to schedule appointment. Confirm the patient belongs to this hospital." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid appointment update." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
  const appointmentId = typeof input.appointmentId === "string" ? input.appointmentId : "";
  if (input.synthetic !== true || input.status !== "CANCELLED" || !appointmentId || appointmentId.length > 128) {
    return NextResponse.json({ error: "Only cancellation of a synthetic appointment is supported." }, { status: 400 });
  }
  try {
    const { session, membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || membership.role === "PATIENT" || !hasPermission(membership.role, "appointment:write")) {
      return NextResponse.json({ error: "Staff authorization required." }, { status: 403 });
    }
    const changed = await withTenantDatabase(organizationId, async (tx) => {
      const result = await tx.appointment.updateMany({
        where: { id: appointmentId, organizationId, status: "SCHEDULED" },
        data: { status: "CANCELLED" }
      });
      return result.count;
    });
    if (!changed) return NextResponse.json({ error: "Appointment not found or no longer cancellable." }, { status: 404 });
    await recordAuditEvent({ membership, action: "UPDATE", resourceType: "APPOINTMENT", resourceId: appointmentId, correlationId: request.headers.get("x-correlation-id") ?? undefined });
    return NextResponse.json({ status: "CANCELLED", updatedBy: session.user.id }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to cancel appointment or organization access denied." }, { status: 403 });
  }
}
