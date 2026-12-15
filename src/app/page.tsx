"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { currentUser, type DemoUser } from "@/lib/local-store";
import { SignOutButton } from "@/components/sign-out-button";

const modules = [
  { name:"Appointments",detail:"Scheduling and demo patient check-in",icon:"◷",status:"Local demo",href:"/appointments" },
  { name:"OPD queue",detail:"Check-in and waiting room queue",icon:"⌁",status:"Local demo",href:"/opd" },
  { name:"Patient services",detail:"Fictional patient registration and directory",icon:"♡",status:"Local demo",href:"/patients" },
  { name:"Clinical workspace",detail:"Clinician-reviewed documentation",icon:"✚",status:"Planned" },
  { name:"Admissions & beds",detail:"Capacity and admission coordination",icon:"▦",status:"Planned" },
  { name:"Laboratory",detail:"Orders, specimens and results workflow",icon:"⌁",status:"Planned" },
  { name:"Pharmacy",detail:"Inventory and medication workflow",icon:"✣",status:"Planned" },
  { name:"Billing & claims",detail:"Estimates, invoices and claim tracking",icon:"₹",status:"Planned" },
  { name:"Staff operations",detail:"Demo staff directory",icon:"♧",status:"Local demo",href:"/staff" }
];
export default function Home() {
  const router=useRouter(); const [user,setUser]=useState<DemoUser|null>(null);
  useEffect(()=>{const found=currentUser();if(!found)router.replace("/sign-in");else setUser(found);},[router]);
  if(!user)return <main className="shell"><section className="main-panel">Loading local workspace…</section></main>;
  return <main className="shell"><aside className="sidebar">
    <Link className="brand" href="/"><span className="brand-mark">M</span><span>MediMind<span className="brand-ai"> AI</span></span></Link>
    <p className="nav-label">WORKSPACE</p><a className="nav-item active" href="#overview">▦ <span>Overview</span></a><a className="nav-item" href="#departments">✚ <span>Departments</span></a><a className="nav-item" href="#agents">✧ <span>AI agents</span></a>
    <div className="sidebar-bottom"><div className="avatar">{user.name.slice(0,2).toUpperCase()}</div><div><strong>{user.name}</strong><small>Local demo profile</small></div></div>
  </aside><section className="main-panel" id="overview">
    <header className="topbar"><div><span className="eyebrow">HOSPITAL OPERATIONS · LOCAL DEMO</span><h1>Welcome, {user.name}</h1><p>Your browser-based demo workspace is ready.</p></div><div className="top-actions"><span className="environment"><i/> LOCAL STORAGE</span><SignOutButton/></div></header>
    <section className="notice"><span className="notice-icon">ⓘ</span><div><strong>Local-only demonstration mode</strong><p>Demo profile and fictional records are saved in this browser only. Clearing browser data or changing devices may remove or hide them. No cloud sync, multi-user access or secure clinical record storage.</p></div></section>
    <section className="notice"><span className="notice-icon">ⓘ</span><div><strong>Patient safety boundary</strong><p>Use fictional data only. Do not enter real patient details, diagnoses, prescriptions or other health information. This is not a production hospital system.</p></div></section>
    <div className="section-heading" id="departments"><div><span className="eyebrow">PLATFORM MODULES</span><h2>Hospital departments</h2><p>A local demonstration of core administrative workflows.</p></div><span className="count">09 MODULES</span></div>
    <div className="module-grid">{modules.map(item=>{const content=<><div className="module-top"><span className="module-icon">{item.icon}</span><span className={item.href?"tag ready":"tag"}>{item.status}</span></div><h3>{item.name}</h3><p>{item.detail}</p><span className="module-link">{item.href?"Open module":"Not available yet"} <span>{item.href?"↗":"—"}</span></span></>;return item.href?<Link className="module-card module-card-link" href={item.href} key={item.name}>{content}</Link>:<article className="module-card module-card-disabled" key={item.name} aria-disabled="true">{content}</article>;})}</div>
    <section className="agent-panel" id="agents"><div><span className="eyebrow">AI COORDINATION</span><h2>MediMind orchestration layer</h2><p>AI agents are not connected in this local demo. Consequential actions require authorized human review.</p></div><div className="agent-state"><span className="pulse"/><strong>Not connected</strong><small>Agent tools are disabled.</small></div></section>
    <footer>MEDIMIND AI · LOCAL DEMO <span>Human-led care. Responsible AI.</span></footer>
  </section></main>;
}
