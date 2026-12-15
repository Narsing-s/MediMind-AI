import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { recordAuditEvent, recordAuditEventInTransaction } from "@/lib/audit";
import { canTransitionOpdVisit, type OpdStatus } from "@/lib/opd-policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function disabled() {
  return NextResponse.json({ error: "Synthetic OPD workflows are disabled." }, { status: 404 });
}

function serviceDateUTC(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function GET(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  try {
    const { membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || membership.role === "PATIENT" || !hasPermission(membership.role, "opd:read")) {
      return NextResponse.json({ error: "Clinical staff access required." }, { status: 403 });
    }
    const serviceDate = serviceDateUTC();
    const visits = await withTenantDatabase(organizationId, (tx) => tx.opdVisit.findMany({
      where: { organizationId, serviceDate, status: { not: "CANCELLED" } },
      orderBy: { checkedInAt: "asc" },
      take: 200,
      select: { id: true, queueNumber: true, checkedInAt: true, status: true, patient: { select: { recordNumber: true } } }
    }));
    await recordAuditEvent({ membership, action: "READ", resourceType: "OPD_QUEUE", correlationId: request.headers.get("x-correlation-id") ?? undefined });
    return NextResponse.json({ visits: visits.map((visit, index) => ({ ...visit, position: index + 1, checkedInAt: visit.checkedInAt.toISOString() })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load OPD queue or organization access denied." }, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid check-in request." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
  const patientId = typeof input.patientId === "string" ? input.patientId : "";
  if (input.synthetic !== true || !patientId || patientId.length > 128) {
    return NextResponse.json({ error: "Only synthetic patient check-ins are accepted." }, { status: 400 });
  }
  try {
    const { session, membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || membership.role === "PATIENT" || !hasPermission(membership.role, "opd:write")) {
      return NextResponse.json({ error: "Nurse, doctor or hospital administrator access required." }, { status: 403 });
    }
    const serviceDate = serviceDateUTC();
    const visit = await withTenantDatabase(organizationId, async (tx) => {
      const patient = await tx.patient.findFirst({ where: { id: patientId, organizationId }, select: { id: true } });
      if (!patient) throw new Error("Patient not found in this hospital.");
      const existing = await tx.opdVisit.findFirst({
        where: { organizationId, patientId, serviceDate, status: { in: ["WAITING", "IN_CONSULTATION"] } },
        select: { id: true, queueNumber: true }
      });
      if (existing) throw new Error("Patient already has an active OPD visit today.");
      const queueNumber = `OPD-${serviceDate.toISOString().slice(0,10).replaceAll("-", "")}-${randomUUID().slice(0,8).toUpperCase()}`;
      const created = await tx.opdVisit.create({
        data: { organizationId, patientId, queueNumber, serviceDate, checkedInByUserId: session.user.id },
        select: { id: true, queueNumber: true, checkedInAt: true, status: true }
      });
      await recordAuditEventInTransaction(tx, { membership, action: "CREATE", resourceType: "OPD_VISIT", resourceId: created.id, correlationId: request.headers.get("x-correlation-id") ?? undefined });
      return created;
    });
    return NextResponse.json({ visit: { ...visit, checkedInAt: visit.checkedInAt.toISOString() } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("already has an active")) return NextResponse.json({ error: message }, { status: 409 });
    if (message.includes("Patient not found")) return NextResponse.json({ error: message }, { status: 404 });
    if (message.includes("OpdVisit_one_active_per_patient_day_key") || (typeof error === "object" && error !== null && "code" in error && error.code === "P2002")) return NextResponse.json({ error: "This patient already has an active OPD visit today. Refresh the queue." }, { status: 409 });
    return NextResponse.json({ error: "Unable to check in synthetic patient or organization access denied." }, { status: 403 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid queue update." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
  const visitId = typeof input.visitId === "string" ? input.visitId : "";
  const nextStatus = input.status;
  if (input.synthetic !== true || !visitId || visitId.length > 128 || !["IN_CONSULTATION", "COMPLETED", "CANCELLED"].includes(String(nextStatus))) {
    return NextResponse.json({ error: "Unsupported OPD queue transition." }, { status: 400 });
  }
  try {
    const { membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || membership.role === "PATIENT" || !hasPermission(membership.role, "opd:write")) {
      return NextResponse.json({ error: "Clinical staff access required." }, { status: 403 });
    }
    const current = await withTenantDatabase(organizationId, (tx) => tx.opdVisit.findFirst({
      where: { id: visitId, organizationId },
      select: { status: true }
    }));
    if (!current) return NextResponse.json({ error: "OPD visit not found." }, { status: 404 });
    if (!canTransitionOpdVisit(membership.role, current.status, nextStatus as OpdStatus)) {
      return NextResponse.json({ error: "This role cannot perform that queue transition." }, { status: 403 });
    }
    const changed = await withTenantDatabase(organizationId, async (tx) => {
      const result = await tx.opdVisit.updateMany({
        where: { id: visitId, organizationId, status: current.status },
        data: { status: nextStatus as "IN_CONSULTATION" | "COMPLETED" | "CANCELLED" }
      });
      if (result.count) await recordAuditEventInTransaction(tx, { membership, action: "UPDATE", resourceType: "OPD_VISIT", resourceId: visitId, correlationId: request.headers.get("x-correlation-id") ?? undefined });
      return result.count;
    });
    if (!changed) return NextResponse.json({ error: "Queue status changed. Refresh and try again." }, { status: 409 });
    return NextResponse.json({ visitId, status: nextStatus }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to update OPD visit or organization access denied." }, { status: 403 });
  }
}
