import { NextRequest, NextResponse } from "next/server";
import { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrganizationMembership, AuthenticationRequiredError, OrganizationAccessDeniedError } from "@/lib/tenant";
import { hasPermission, type HospitalRole } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: Promise<{ appointmentId: string }> }) {
  try {
    const { appointmentId } = await context.params;
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    const input = body as Record<string, unknown>;
    const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
    const status = typeof input.status === "string" ? input.status : "";
    if (!(Object.values(AppointmentStatus) as string[]).includes(status)) return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });
    const { session, membership } = await requireOrganizationMembership(organizationId);
    const role = membership.role as HospitalRole;
    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, organizationId, ...(role === "PATIENT" ? { patient: { userId: session.user.id } } : {}) },
      select: { id: true, status: true }
    });
    if (!appointment) return NextResponse.json({ error: "APPOINTMENT_NOT_FOUND" }, { status: 404 });
    if (role === "PATIENT") {
      if (status !== "CANCELLED" || appointment.status !== "REQUESTED") return NextResponse.json({ error: "PATIENTS_MAY_ONLY_CANCEL_PENDING_REQUESTS" }, { status: 403 });
    } else if (!hasPermission(role, "appointment:write")) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    } else {
      const allowed: Record<string, string[]> = {
        REQUESTED: ["CONFIRMED", "CANCELLED"],
        CONFIRMED: ["CANCELLED", "COMPLETED"],
        CANCELLED: [],
        COMPLETED: []
      };
      if (!allowed[appointment.status]?.includes(status)) return NextResponse.json({ error: "INVALID_STATUS_TRANSITION" }, { status: 409 });
    }
    const updated = await prisma.$transaction(async tx => {
      const result = await tx.appointment.update({
        where: { id: appointment.id },
        data: { status: status as AppointmentStatus },
        select: { id: true, status: true, scheduledAt: true }
      });
      await tx.auditEvent.create({ data: { organizationId, actorUserId: session.user.id, action: "UPDATE", resourceType: "APPOINTMENT", resourceId: appointment.id } });
      return result;
    });
    return NextResponse.json({ appointment: updated }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    if (error instanceof OrganizationAccessDeniedError) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    return NextResponse.json({ error: "REQUEST_FAILED" }, { status: 400 });
  }
}
