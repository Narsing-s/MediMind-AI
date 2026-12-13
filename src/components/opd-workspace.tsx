"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type PatientOption = { id: string; recordNumber: string };
type Visit = { id: string; queueNumber: string; checkedInAt: string; status: "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED"; patient: { recordNumber: string }; position: number };

export function OpdWorkspace({ organizationId, patients, role }: { organizationId: string; patients: PatientOption[]; role: string }) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [patientId, setPatientId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/opd?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" });
    const result = await response.json() as { visits?: Visit[]; error?: string };
    if (!response.ok) throw new Error(result.error ?? "Unable to load OPD queue.");
    setVisits(result.visits ?? []);
  }, [organizationId]);

  useEffect(() => { void load().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : "Unable to load queue.")); }, [load]);

  async function checkIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/opd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, patientId, synthetic: true })
      });
      const result = await response.json() as { error?: string; visit?: Visit };
      if (!response.ok) throw new Error(result.error ?? "Unable to check in patient.");
      setMessage(`Checked in successfully. Queue token: ${result.visit?.queueNumber ?? "created"}`);
      setPatientId("");
      await load();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to check in patient.");
    } finally {
      setBusy(false);
    }
  }

  async function transition(visitId: string, status: "IN_CONSULTATION" | "COMPLETED" | "CANCELLED") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/opd", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, visitId, status, synthetic: true })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to update queue.");
      setMessage("OPD queue updated.");
      await load();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to update queue.");
    } finally {
      setBusy(false);
    }
  }

  const canStart = role === "DOCTOR" || role === "HOSPITAL_ADMIN";
  const activeVisits = visits.filter((visit) => visit.status === "WAITING" || visit.status === "IN_CONSULTATION");
  return <div className="opd-layout">
    <section className="patient-form-card">
      <div className="patient-card-heading"><div><span className="eyebrow">FRONT DESK</span><h2>Patient check-in</h2></div><span className="synthetic-chip">Demo only</span></div>
      {patients.length === 0 ? <p className="appointment-empty-note">Register a synthetic patient before checking in.</p> :
        <form className="patient-form" onSubmit={checkIn}>
          <label>Patient record<select value={patientId} onChange={(event) => setPatientId(event.target.value)} required><option value="" disabled>Select a patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.recordNumber}</option>)}</select></label>
          <button className="auth-submit" disabled={busy || !patientId}>{busy ? "Checking in…" : "Check in to OPD queue"}</button>
        </form>}
      {message && <p className="patient-feedback" role="status">{message}</p>}
      <p className="patient-form-footnote">A patient may have only one active OPD visit per UTC service day. This is a queue demo, not clinical triage or emergency prioritization.</p>
      <div className="opd-stats"><div><strong>{activeVisits.length}</strong><span>Active queue</span></div><div><strong>{visits.filter((visit) => visit.status === "COMPLETED").length}</strong><span>Completed</span></div></div>
    </section>
    <section className="patient-directory-card"><div className="patient-card-heading"><div><span className="eyebrow">TODAY’S QUEUE · UTC</span><h2>OPD waiting room</h2></div><span className="count">{visits.length} VISITS</span></div>
      {visits.length === 0 ? <div className="patient-empty"><span>◷</span><strong>Queue is empty</strong><p>Check in a synthetic patient to create the first queue token.</p></div> :
        <div className="patient-table-wrap"><table className="patient-table"><thead><tr><th>Position</th><th>Queue token</th><th>Patient record</th><th>Checked in</th><th>Status</th><th>Action</th></tr></thead><tbody>{visits.map((visit) => <tr key={visit.id}><td><strong>#{visit.position}</strong></td><td>{visit.queueNumber}</td><td>{visit.patient.recordNumber}</td><td>{new Date(visit.checkedInAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}</td><td><span className={`appointment-status ${visit.status === "WAITING" ? "scheduled" : ""}`}>{visit.status.replaceAll("_", " ")}</span></td><td>{visit.status === "WAITING" ? <div className="queue-actions">{canStart && <button className="queue-action" disabled={busy} onClick={() => void transition(visit.id, "IN_CONSULTATION")}>Call</button>}<button className="cancel-appointment" disabled={busy} onClick={() => void transition(visit.id, "CANCELLED")}>Cancel</button></div> : visit.status === "IN_CONSULTATION" && canStart ? <button className="queue-action" disabled={busy} onClick={() => void transition(visit.id, "COMPLETED")}>Complete</button> : "—"}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
