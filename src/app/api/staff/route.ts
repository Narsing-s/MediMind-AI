import { NextRequest, NextResponse } from "next/server";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { recordAuditEvent, recordAuditEventInTransaction } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function disabled() {
  return NextResponse.json({ error: "Synthetic staff workflows are disabled." }, { status: 404 });
}

export async function GET(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  try {
    const { membership } = await requireOrganizationMembership(organizationId);
    if (membership.role !== "HOSPITAL_ADMIN" || !hasPermission(membership.role, "staff:manage")) {
      return NextResponse.json({ error: "Hospital administrator access required." }, { status: 403 });
    }
    const profiles = await withTenantDatabase(organizationId, (tx) => tx.staffProfile.findMany({
      where: { organizationId, isActive: true },
      orderBy: [{ department: "asc" }, { displayName: "asc" }],
      take: 200,
      select: { id: true, userId: true, displayName: true, designation: true, department: true, extension: true }
    }));
    const candidates = await prisma.membership.findMany({
      where: { organizationId, status: "ACTIVE", role: { in: ["DOCTOR", "NURSE"] }, userId: { notIn: profiles.map((profile) => profile.userId) } },
      select: { userId: true, role: true, user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
      take: 200
    });
    await recordAuditEvent({ membership, action: "READ", resourceType: "STAFF_PROFILE" });
    return NextResponse.json({
      profiles,
      eligibleStaff: candidates.map((item) => ({ userId: item.userId, role: item.role, name: item.user.name, email: item.user.email }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load staff directory or organization access denied." }, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return disabled();
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid staff profile." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
  const userId = typeof input.userId === "string" ? input.userId : "";
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const designation = typeof input.designation === "string" ? input.designation.trim() : "";
  const department = typeof input.department === "string" ? input.department.trim() : "";
  const extension = typeof input.extension === "string" ? input.extension.trim() : "";
  if (input.synthetic !== true || !userId || userId.length > 128 ||
      !/^[\p{L} .'-]{2,80}$/u.test(displayName) ||
      !/^[\p{L} .'-]{2,80}$/u.test(designation) ||
      !/^[\p{L}0-9 &().'-]{2,80}$/u.test(department) ||
      (extension && !/^[0-9-]{2,10}$/.test(extension))) {
    return NextResponse.json({ error: "Enter valid synthetic staff profile details." }, { status: 400 });
  }
  try {
    const { membership } = await requireOrganizationMembership(organizationId);
    if (membership.role !== "HOSPITAL_ADMIN" || !hasPermission(membership.role, "staff:manage")) {
      return NextResponse.json({ error: "Hospital administrator access required." }, { status: 403 });
    }
    const target = await prisma.membership.findFirst({
      where: { organizationId, userId, status: "ACTIVE", role: { in: ["DOCTOR", "NURSE"] } },
      select: { userId: true }
    });
    if (!target) return NextResponse.json({ error: "Select an active doctor or nurse in this hospital." }, { status: 400 });
    const profile = await withTenantDatabase(organizationId, async (tx) => {
      const existingProfile = await tx.staffProfile.findUnique({ where: { organizationId_userId: { organizationId, userId } }, select: { id: true } });
      const createdProfile = await tx.staffProfile.upsert({
      where: { organizationId_userId: { organizationId, userId } },
      create: { organizationId, userId, displayName, designation, department, extension: extension || null },
      update: { displayName, designation, department, extension: extension || null, isActive: true },
      select: { id: true, userId: true, displayName: true, designation: true, department: true, extension: true }
      });
      await recordAuditEventInTransaction(tx, { membership, action: existingProfile ? "UPDATE" : "CREATE", resourceType: "STAFF_PROFILE", resourceId: createdProfile.id, correlationId: request.headers.get("x-correlation-id") ?? undefined });
      return createdProfile;
    });
    return NextResponse.json({ profile }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to save staff profile or organization access denied." }, { status: 403 });
  }
}
