import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StaffWorkspace } from "@/components/staff-workspace";
import { syntheticPatientModeEnabled } from "@/lib/synthetic-mode";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const membership = await prisma.membership.findFirst({
    where: { userId: session.user.id, status: "ACTIVE", role: "HOSPITAL_ADMIN" },
    select: { organizationId: true, organization: { select: { name: true } } },
    orderBy: { createdAt: "asc" }
  });
  if (!membership) return <main className="patient-page"><Link href="/">← Dashboard</Link><h1>Staff directory</h1><p>Hospital administrator membership is required.</p></main>;
  return <main className="patient-page">
    <header className="patient-page-header"><div><Link href="/">← Hospital dashboard</Link><span className="eyebrow">STAFF OPERATIONS</span><h1>Staff directory</h1><p>{membership.organization.name} · development workspace</p></div><span className="synthetic-chip">Synthetic data only</span></header>
    {!syntheticPatientModeEnabled() ? <div className="patient-warning"><strong>Staff workflows are disabled.</strong><p>Enable the synthetic-only development flag locally. Production staff operations are not supported by this release.</p></div> : <StaffWorkspace organizationId={membership.organizationId} />}
    <p className="patient-disclaimer">Profiles describe existing doctor and nurse memberships only. This does not validate qualifications, registration, credentialing, employment status or shift availability.</p>
  </main>;
}
