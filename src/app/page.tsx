const departments = [
  { name: "Appointments", detail: "Scheduling and patient check-in", icon: "◷", status: "Foundation" },
  { name: "Patient services", detail: "Registration and patient directory", icon: "♡", status: "Planned" },
  { name: "Clinical workspace", detail: "Clinician-reviewed documentation", icon: "✚", status: "Planned" },
  { name: "Admissions & beds", detail: "Capacity and admission coordination", icon: "▦", status: "Planned" },
  { name: "Laboratory", detail: "Orders, specimens and results workflow", icon: "⌁", status: "Planned" },
  { name: "Pharmacy", detail: "Inventory and medication workflow", icon: "✣", status: "Planned" },
  { name: "Billing & claims", detail: "Estimates, invoices and claim tracking", icon: "₹", status: "Planned" },
  { name: "Staff operations", detail: "Teams, shifts and task coordination", icon: "♧", status: "Planned" }
];
export default function Home() {
  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark">M</span><span>MediMind<span className="brand-ai"> AI</span></span></a>
      <p className="nav-label">WORKSPACE</p>
      <a className="nav-item active" href="#overview">▦ <span>Overview</span></a>
      <a className="nav-item" href="#departments">✚ <span>Departments</span></a>
      <a className="nav-item" href="#agents">✧ <span>AI agents</span></a>
      <div className="sidebar-bottom"><div className="avatar">MM</div><div><strong>Demo workspace</strong><small>Local preview · synthetic data</small></div></div>
    </aside>
    <section className="main-panel" id="overview">
      <header className="topbar"><div><span className="eyebrow">HOSPITAL OPERATIONS</span><h1>Good day, care team</h1><p>Your hospital workspace foundation is ready to configure.</p></div><span className="environment"><i/> DEVELOPMENT</span></header>
      <section className="notice"><span className="notice-icon">ⓘ</span><div><strong>Safe development environment</strong><p>This preview contains no patient records. Use synthetic data only; clinical and operational workflows are not yet enabled.</p></div></section>
      <div className="section-heading" id="departments"><div><span className="eyebrow">PLATFORM MODULES</span><h2>Hospital departments</h2><p>A unified workspace, built one safe workflow at a time.</p></div><span className="count">08 MODULES</span></div>
      <div className="module-grid">{departments.map((item) => <article className="module-card" key={item.name}><div className="module-top"><span className="module-icon">{item.icon}</span><span className={item.status === "Foundation" ? "tag ready" : "tag"}>{item.status}</span></div><h3>{item.name}</h3><p>{item.detail}</p><span className="module-link">View module <span>↗</span></span></article>)}</div>
      <section className="agent-panel" id="agents"><div><span className="eyebrow">AI COORDINATION</span><h2>MediMind orchestration layer</h2><p>Specialized agents will assist with bounded tasks, explain their actions, and request authorized human approval before consequential operations.</p></div><div className="agent-state"><span className="pulse"/> <strong>Not connected</strong><small>Agent tools are disabled until safety controls and access policies are implemented.</small></div></section>
      <footer>MEDIMIND AI · EARLY FOUNDATION <span>Human-led care. Responsible AI.</span></footer>
    </section>
  </main>;
}
