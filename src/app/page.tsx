import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

const departments = [
  { name: "Appointments", detail: "Scheduling and patient check-in", icon: "◷", status: "Foundation", href: "/appointments" },
  { name: "OPD queue", detail: "Patient check-in and waiting room", icon: "⌁", status: "Foundation", href: "/opd" },
  { name: "Patient services", detail: "Registration and patient directory", icon: "♡", status: "Foundation", href: "/patients" },
  { name: "Clinical workspace", detail: "Clinician-reviewed documentation", icon: "✚", status: "Planned" },
  { name: "Admissions & beds", detail: "Capacity and admission coordination", icon: "▦", status: "Planned" },
  { name: "Laboratory", detail: "Orders, specimens and results workflow", icon: "⌁", status: "Planned" },
  { name: "Pharmacy", detail: "Inventory and medication workflow", icon: "✣", status: "Planned" },
  { name: "Billing & claims", detail: "Estimates, invoices and claim tracking", icon: "₹", status: "Planned" },
  { name: "Staff operations", detail: "Doctor and nurse directory", icon: "♧", status: "Foundation", href: "/staff" }
];

export default async function Home() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const memberships = await prisma.membership.findMany({
    where: { userId: session.user.id, status: "ACTIVE" },
    select: { role: true, organization: { select: { id: true, name: true } } }
  });

  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark">M</span><span>MediMind<span className="brand-ai"> AI</span></span></a>
      <p className="nav-label">WORKSPACE</p>
      <a className="nav-item active" href="#overview">▦ <span>Overview</span></a>
      <a className="nav-item" href="#departments">✚ <span>Departments</span></a>
      <a className="nav-item" href="#agents">✧ <span>AI agents</span></a>
      <div className="sidebar-bottom"><div className="avatar">{session.user.name.slice(0,2).toUpperCase()}</div><div><strong>{session.user.name}</strong><small>{memberships.length ? memberships.map(m => m.organization.name).join(", ") : "No hospital assigned"}</small></div></div>
    </aside>
    <section className="main-panel" id="overview">
      <header className="topbar"><div><span className="eyebrow">HOSPITAL OPERATIONS</span><h1>Welcome, {session.user.name}</h1><p>Your hospital workspace foundation is ready to configure.</p></div><div className="top-actions"><span className="environment"><i/> DEVELOPMENT</span><SignOutButton /></div></header>
      {memberships.length === 0 && <section className="notice"><span className="notice-icon">ⓘ</span><div><strong>Your account is registered, but no hospital is assigned yet.</strong><p>Ask your hospital administrator to provision your organization membership. Until then, no hospital records or department tools are available.</p></div></section>}
      <section className="notice"><span className="notice-icon">ⓘ</span><div><strong>Safe development environment</strong><p>Patient, appointment, staff profile and OPD queue demos are available with synthetic records only. Clinical records and decision support remain disabled.</p></div></section>
      <div className="section-heading" id="departments"><div><span className="eyebrow">PLATFORM MODULES</span><h2>Hospital departments</h2><p>A unified workspace, built one safe workflow at a time.</p></div><span className="count">09 MODULES</span></div>
      <div className="module-grid">{departments.map((item) => <article className="module-card" key={item.name}><div className="module-top"><span className="module-icon">{item.icon}</span><span className={item.status === "Foundation" ? "tag ready" : "tag"}>{item.status}</span></div><h3>{item.name}</h3><p>{item.detail}</p><a className="module-link" href={"href" in item ? item.href : "#"}>View module <span>↗</span></a></article>)}</div>
      <section className="agent-panel" id="agents"><div><span className="eyebrow">AI COORDINATION</span><h2>MediMind orchestration layer</h2><p>Specialized agents will assist with bounded tasks, explain their actions, and request authorized human approval before consequential operations.</p></div><div className="agent-state"><span className="pulse"/> <strong>Not connected</strong><small>Agent tools are disabled until safety controls and access policies are implemented.</small></div></section>
      <footer>MEDIMIND AI · EARLY FOUNDATION <span>Human-led care. Responsible AI.</span></footer>
    </section>
  </main>;
}
