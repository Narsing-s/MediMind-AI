"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type EligibleStaff = { userId: string; role: "DOCTOR" | "NURSE"; name: string; email: string };
type StaffProfile = { id: string; userId: string; displayName: string; designation: string; department: string; extension: string | null };

export function StaffWorkspace({ organizationId }: { organizationId: string }) {
  const [profiles, setProfiles] = useState<StaffProfile[]>([]);
  const [eligible, setEligible] = useState<EligibleStaff[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [designation, setDesignation] = useState("Doctor");
  const [department, setDepartment] = useState("General Medicine");
  const [extension, setExtension] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/staff?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" });
    const result = await response.json() as { profiles?: StaffProfile[]; eligibleStaff?: EligibleStaff[]; error?: string };
    if (!response.ok) throw new Error(result.error ?? "Unable to load staff directory.");
    setProfiles(result.profiles ?? []);
    setEligible(result.eligibleStaff ?? []);
    if (result.eligibleStaff?.length) {
      setSelectedUser(result.eligibleStaff[0].userId);
      setDisplayName(result.eligibleStaff[0].name);
    }
  }, [organizationId]);

  useEffect(() => { void load().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : "Unable to load staff.")); }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, userId: selectedUser, displayName, designation, department, extension, synthetic: true })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to save staff profile.");
      setMessage("Staff profile saved.");
      await load();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to save staff profile.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="staff-layout">
    <section className="patient-form-card">
      <div className="patient-card-heading"><div><span className="eyebrow">STAFF DIRECTORY</span><h2>Create staff profile</h2></div><span className="synthetic-chip">Demo only</span></div>
      {eligible.length === 0 ? <p className="appointment-empty-note">No active doctor or nurse memberships are available without an existing profile. A hospital administrator must first provision staff accounts.</p> :
        <form className="patient-form" onSubmit={submit}>
          <label>Hospital member<select value={selectedUser} onChange={(event) => { const item = eligible.find((candidate) => candidate.userId === event.target.value); setSelectedUser(event.target.value); if (item) { setDisplayName(item.name); setDesignation(item.role === "DOCTOR" ? "Doctor" : "Nurse"); } }} required>{eligible.map((item) => <option key={item.userId} value={item.userId}>{item.name} · {item.role} · {item.email}</option>)}</select></label>
          <label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} required /></label>
          <label>Designation<input value={designation} onChange={(event) => setDesignation(event.target.value)} maxLength={80} required /></label>
          <label>Department<input value={department} onChange={(event) => setDepartment(event.target.value)} maxLength={80} required /></label>
          <label>Internal extension <span className="optional-label">(optional)</span><input value={extension} onChange={(event) => setExtension(event.target.value)} maxLength={10} inputMode="numeric" /></label>
          <button className="auth-submit" disabled={busy}>{busy ? "Saving…" : "Save staff profile"}</button>
        </form>}
      {message && <p className="patient-feedback" role="status">{message}</p>}
      <p className="patient-form-footnote">Only active doctor and nurse memberships can be listed. This screen does not verify professional licences or credentials.</p>
    </section>
    <section className="patient-directory-card"><div className="patient-card-heading"><div><span className="eyebrow">HOSPITAL TEAM</span><h2>Active staff profiles</h2></div><span className="count">{profiles.length}</span></div>
      {profiles.length === 0 ? <div className="patient-empty"><span>♧</span><strong>No staff profiles configured</strong><p>Create profiles for existing hospital doctor and nurse accounts.</p></div> :
        <div className="staff-list">{profiles.map((profile) => <article className="staff-row" key={profile.id}><div className="staff-avatar">{profile.displayName.split(/\s+/).slice(0,2).map((part) => part[0]).join("").toUpperCase()}</div><div className="staff-info"><strong>{profile.displayName}</strong><span>{profile.designation} · {profile.department}</span></div>{profile.extension && <span className="staff-extension">Ext. {profile.extension}</span>}</article>)}</div>}
    </section>
  </div>;
}
