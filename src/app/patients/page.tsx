import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { recordAuditEvent } from "@/lib/audit";
import { decryptPatientProfile } from "@/lib/patient-encryption";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { PatientRegistrationForm } from "@/components/patient-registration-form";

export const dynamic = "force-dynamic";

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ organizationId?: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const params = await searchParams;
  const memberships = await prisma.membership.findMany({
    where: { userId: session.user.id, status: "ACTIVE" },
    select: { organizationId: true, role: true, organization: { select: { name: true } } },
    orderBy: { createdAt: "asc" }
  });
  const selected = memberships.find((item) => item.organizationId === params.organizationId) ?? memberships[0];
  if (!selected) return <main className="patient-page"><Link href="/">← Dashboard</Link><h1>Patient directory</h1><p>You do not have an active hospital membership.</p></main>;
  if (!isHospitalRole(selected.role) || !hasPermission(selected.role, "patient:read")) {
    return <main className="patient-page"><Link href="/">← Dashboard</Link><h1>Patient directory</h1><p>Your hospital role does not allow access to this directory.</p></main>;
  }

  let patients: Array<{ id: string; recordNumber: string; givenName: string; familyName: string; dateOfBirth: string; createdAt: string }> = [];
  let loadError = "";
  if (syntheticPatientModeEnabled()) {
    try {
      await requireOrganizationMembership(selected.organizationId);
      const rows = await withTenantDatabase(selected.organizationId, (tx) => tx.patient.findMany({
        where: { organizationId: selected.organizationId },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, recordNumber: true, profileCiphertext: true, createdAt: true }
      }));
      patients = rows.map((row) => ({ id: row.id, recordNumber: row.recordNumber, ...decryptPatientProfile(row.profileCiphertext), createdAt: row.createdAt.toISOString() }));
      await recordAuditEvent({ membership: { organizationId: selected.organizationId, userId: session.user.id }, action: "READ", resourceType: "PATIENT" });
    } catch {
      loadError = "Unable to load the synthetic directory. Check the database migration and encryption key.";
    }
  }

  const canRegister = isHospitalRole(selected.role) && hasPermission(selected.role, "patient:write");
  return <main className="patient-page">
    <header className="patient-page-header"><div><Link href="/">← Hospital dashboard</Link><span className="eyebrow">PATIENT SERVICES</span><h1>Patient directory</h1><p>{selected.organization.name} · development workspace</p></div><span className="synthetic-chip">Synthetic data only</span></header>
    {!syntheticPatientModeEnabled() && <div className="patient-warning"><strong>Patient workflows are disabled.</strong><p>Enable the synthetic-only development flag locally. Production patient records are not supported.</p></div>}
    {loadError && <div className="patient-warning">{loadError}</div>}
    <div className="patient-layout">
      {canRegister && syntheticPatientModeEnabled() && <PatientRegistrationForm organizationId={selected.organizationId} />}
      <section className="patient-directory-card"><div className="patient-card-heading"><div><span className="eyebrow">HOSPITAL RECORDS</span><h2>Registered patients</h2></div><span className="count">{patients.length} / 100</span></div>
        {patients.length === 0 ? <div className="patient-empty"><span>♡</span><strong>No synthetic patient records yet</strong><p>Register a fictional patient to test the directory and tenant-scoped access.</p></div> :
          <div className="patient-table-wrap"><table className="patient-table"><thead><tr><th>Record number</th><th>Patient</th><th>Date of birth</th><th>Created</th></tr></thead><tbody>{patients.map((patient) => <tr key={patient.id}><td><strong>{patient.recordNumber}</strong></td><td>{patient.givenName} {patient.familyName}</td><td>{patient.dateOfBirth}</td><td>{new Date(patient.createdAt).toLocaleDateString("en-IN")}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
    <p className="patient-disclaimer">MediMind AI development preview. No real patient data, diagnoses, treatment, or clinical decisions are supported.</p>
  </main>;
}
