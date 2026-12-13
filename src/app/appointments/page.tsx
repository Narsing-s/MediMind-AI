import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { recordAuditEvent } from "@/lib/audit";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { AppointmentWorkspace } from "@/components/appointment-workspace";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const memberships = await prisma.membership.findMany({
    where: { userId: session.user.id, status: "ACTIVE" },
    select: { organizationId: true, role: true, organization: { select: { name: true } } },
    orderBy: { createdAt: "asc" }
  });
  const selected = memberships[0];
  if (!selected) return <main className="patient-page"><Link href="/">← Dashboard</Link><h1>Appointments</h1><p>You do not have an active hospital membership.</p></main>;
  if (!isHospitalRole(selected.role) || selected.role === "PATIENT" || !hasPermission(selected.role, "appointment:read")) {
    return <main className="patient-page"><Link href="/">← Dashboard</Link><h1>Appointments</h1><p>Your hospital role does not allow appointment access.</p></main>;
  }
  let patients: Array<{ id: string; recordNumber: string }> = [];
  let appointments: Array<{ id: string; patientId: string; patientRecordNumber: string; startsAt: string; status: "SCHEDULED" | "CANCELLED" | "COMPLETED" }> = [];
  let loadError = "";
  if (syntheticPatientModeEnabled()) {
    try {
      await requireOrganizationMembership(selected.organizationId);
      const data = await withTenantDatabase(selected.organizationId, async (tx) => {
        const [patientRows, appointmentRows] = await Promise.all([
          tx.patient.findMany({ where: { organizationId: selected.organizationId }, select: { id: true, recordNumber: true }, orderBy: { recordNumber: "asc" }, take: 100 }),
          tx.appointment.findMany({ where: { organizationId: selected.organizationId }, select: { id: true, patientId: true, startsAt: true, status: true, patient: { select: { recordNumber: true } } }, orderBy: { startsAt: "asc" }, take: 100 })
        ]);
        return { patientRows, appointmentRows };
      });
      patients = data.patientRows;
      appointments = data.appointmentRows.map((row) => ({ id: row.id, patientId: row.patientId, patientRecordNumber: row.patient.recordNumber, startsAt: row.startsAt.toISOString(), status: row.status }));
      await recordAuditEvent({ membership: { organizationId: selected.organizationId, userId: session.user.id }, action: "READ", resourceType: "APPOINTMENT" });
    } catch {
      loadError = "Unable to load the synthetic scheduling workspace. Check database migration and encryption configuration.";
    }
  }
  return <main className="patient-page">
    <header className="patient-page-header"><div><Link href="/">← Hospital dashboard</Link><span className="eyebrow">PATIENT SERVICES</span><h1>Appointments</h1><p>{selected.organization.name} · development workspace</p></div><span className="synthetic-chip">Synthetic data only</span></header>
    {!syntheticPatientModeEnabled() && <div className="patient-warning"><strong>Appointment workflows are disabled.</strong><p>Enable the synthetic-only development flag locally. Real patient scheduling is not supported.</p></div>}
    {loadError && <div className="patient-warning">{loadError}</div>}
    {syntheticPatientModeEnabled() && <AppointmentWorkspace organizationId={selected.organizationId} patients={patients} appointments={appointments} />}
    <p className="patient-disclaimer">Scheduling foundation only. No clinician availability, clinical triage, diagnosis, treatment or emergency workflow is implemented.</p>
  </main>;
}
