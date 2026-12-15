import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, isHospitalRole } from "@/lib/permissions";
import { requireOrganizationMembership } from "@/lib/tenant";
import { withTenantDatabase } from "@/lib/tenant-db";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";
import { OpdWorkspace } from "@/components/opd-workspace";

export const dynamic = "force-dynamic";

export default async function OpdPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const membership = await prisma.membership.findFirst({
    where: { userId: session.user.id, status: "ACTIVE", role: { in: ["HOSPITAL_ADMIN", "DOCTOR", "NURSE"] } },
    select: { organizationId: true, role: true, organization: { select: { name: true } } },
    orderBy: { createdAt: "asc" }
  });
  if (!membership || !isHospitalRole(membership.role) || !hasPermission(membership.role, "opd:read")) {
    return <main className="patient-page"><Link href="/">← Dashboard</Link><h1>OPD queue</h1><p>Doctor, nurse or hospital administrator access is required.</p></main>;
  }
  let patients: Array<{ id: string; recordNumber: string }> = [];
  let loadError = "";
  if (syntheticPatientModeEnabled()) {
    try {
      await requireOrganizationMembership(membership.organizationId);
      patients = await withTenantDatabase(membership.organizationId, (tx) => tx.patient.findMany({
        where: { organizationId: membership.organizationId },
        orderBy: { recordNumber: "asc" },
        take: 100,
        select: { id: true, recordNumber: true }
      }));
    } catch {
      loadError = "Unable to load the synthetic patient list. Check database migration and tenant database configuration.";
    }
  }
  return <main className="patient-page">
    <header className="patient-page-header"><div><Link href="/">← Hospital dashboard</Link><span className="eyebrow">OUTPATIENT DEPARTMENT</span><h1>OPD check-in & queue</h1><p>{membership.organization.name} · development workspace</p></div><span className="synthetic-chip">Synthetic data only</span></header>
    {!syntheticPatientModeEnabled() && <div className="patient-warning"><strong>OPD workflows are disabled.</strong><p>Enable the synthetic-only development flag locally. Real patient operations are not supported.</p></div>}
    {loadError && <div className="patient-warning">{loadError}</div>}
    {syntheticPatientModeEnabled() && <OpdWorkspace organizationId={membership.organizationId} patients={patients} role={membership.role} />}
    <p className="patient-disclaimer">Queue ordering is chronological. This module does not perform medical triage, emergency prioritization, diagnosis, treatment, or clinician decision support.</p>
  </main>;
}
