import { NextRequest, NextResponse } from "next/server";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { decryptPatientProfile, encryptPatientProfile } from "@/lib/patient-encryption";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { recordAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unavailable() {
  return NextResponse.json({ error: "Synthetic patient workflows are disabled. Real patient data is not supported by this release." }, { status: 404 });
}

export async function GET(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return unavailable();
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  try {
    const { session, membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || !hasPermission(membership.role, "patient:read")) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    const rows = await withTenantDatabase(organizationId, (tx) =>
      tx.patient.findMany({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, recordNumber: true, profileCiphertext: true, createdAt: true }
      })
    );
    await recordAuditEvent({ membership, action: "READ", resourceType: "PATIENT", correlationId: request.headers.get("x-correlation-id") ?? undefined });
    return NextResponse.json({
      patients: rows.map((row) => ({
        id: row.id,
        recordNumber: row.recordNumber,
        ...decryptPatientProfile(row.profileCiphertext),
        createdAt: row.createdAt.toISOString()
      })),
      viewer: session.user.id
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Authentication required")) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    if (message.includes("membership") || message.includes("organization")) return NextResponse.json({ error: "Organization access denied." }, { status: 403 });
    return NextResponse.json({ error: "Unable to load patient directory." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!syntheticPatientModeEnabled()) return unavailable();
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid patient payload." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId : "";
  const recordNumber = typeof input.recordNumber === "string" ? input.recordNumber.trim().toUpperCase() : "";
  const givenName = typeof input.givenName === "string" ? input.givenName.trim() : "";
  const familyName = typeof input.familyName === "string" ? input.familyName.trim() : "";
  const dateOfBirth = typeof input.dateOfBirth === "string" ? input.dateOfBirth : "";
  if (input.synthetic !== true) return NextResponse.json({ error: "Only explicitly synthetic test records are accepted." }, { status: 400 });
  if (!/^[A-Z0-9-]{3,32}$/.test(recordNumber) || !/^[\p{L} .'-]{1,60}$/u.test(givenName) ||
      !/^[\p{L} .'-]{1,60}$/u.test(familyName) || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      Number.isNaN(Date.parse(dateOfBirth)) || new Date(dateOfBirth).toISOString().slice(0, 10) !== dateOfBirth ||
      dateOfBirth > new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: "Enter a valid demo record number, name and date of birth." }, { status: 400 });
  }
  try {
    const { session, membership } = await requireOrganizationMembership(organizationId);
    if (!isHospitalRole(membership.role) || !hasPermission(membership.role, "patient:write")) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    const created = await withTenantDatabase(organizationId, (tx) => tx.patient.create({
      data: {
        organizationId,
        recordNumber,
        profileCiphertext: encryptPatientProfile({ givenName, familyName, dateOfBirth }),
        createdByUserId: session.user.id
      },
      select: { id: true, recordNumber: true, createdAt: true }
    }));
    await recordAuditEvent({ membership, action: "CREATE", resourceType: "PATIENT", resourceId: created.id, correlationId: request.headers.get("x-correlation-id") ?? undefined });
    return NextResponse.json({ patient: { ...created, createdAt: created.createdAt.toISOString(), givenName, familyName, dateOfBirth } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Authentication required")) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    if (message.includes("membership") || message.includes("organization")) return NextResponse.json({ error: "Organization access denied." }, { status: 403 });
    if (message.includes("Unique constraint")) return NextResponse.json({ error: "That demo record number already exists in this hospital." }, { status: 409 });
    return NextResponse.json({ error: "Unable to create synthetic patient. Check encryption configuration and database migration." }, { status: 500 });
  }
}
