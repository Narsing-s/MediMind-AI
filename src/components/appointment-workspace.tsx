"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type PatientOption = { id: string; recordNumber: string };
type AppointmentRow = { id: string; patientId: string; patientRecordNumber: string; startsAt: string; status: "SCHEDULED" | "CANCELLED" | "COMPLETED" };

export function AppointmentWorkspace({ organizationId, patients, appointments }: {
  organizationId: string;
  patients: PatientOption[];
  appointments: AppointmentRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          patientId: String(form.get("patientId") ?? ""),
          startsAt: new Date(String(form.get("startsAt") ?? "")).toISOString(),
          synthetic: true
        })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to schedule appointment.");
      formElement.reset();
      setMessage("Synthetic appointment scheduled.");
      router.refresh();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to schedule appointment.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, appointmentId: id, status: "CANCELLED", synthetic: true })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to cancel appointment.");
      setMessage("Appointment cancelled.");
      router.refresh();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to cancel appointment.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="appointment-workspace">
    <section className="patient-form-card">
      <div className="patient-card-heading"><div><span className="eyebrow">SCHEDULING</span><h2>Book an appointment</h2></div><span className="synthetic-chip">Synthetic only</span></div>
      {patients.length === 0 ? <p className="appointment-empty-note">Register a synthetic patient first to enable scheduling.</p> :
        <form className="patient-form" onSubmit={schedule}>
          <label>Patient<select name="patientId" required defaultValue=""><option value="" disabled>Select a demo patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.recordNumber}</option>)}</select></label>
          <label>Appointment date and time<input name="startsAt" type="datetime-local" min={new Date(Date.now() + 5 * 60 * 1000).toISOString().slice(0,16)} required /></label>
          <button className="auth-submit" disabled={busy}>{busy ? "Saving…" : "Schedule synthetic appointment"}</button>
        </form>}
      {message && <p className="patient-feedback" role="status">{message}</p>}
      <p className="patient-form-footnote">No clinician assignment, diagnosis, clinical note or treatment plan is created.</p>
    </section>
    <section className="patient-directory-card"><div className="patient-card-heading"><div><span className="eyebrow">UPCOMING AND RECENT</span><h2>Appointments</h2></div><span className="count">{appointments.length} / 100</span></div>
      {appointments.length === 0 ? <div className="patient-empty"><span>◷</span><strong>No demo appointments</strong><p>Schedule a fictional appointment to test this workflow.</p></div> :
        <div className="patient-table-wrap"><table className="patient-table"><thead><tr><th>Patient record</th><th>Date & time</th><th>Status</th><th>Action</th></tr></thead><tbody>{appointments.map((appointment) => <tr key={appointment.id}><td><strong>{appointment.patientRecordNumber}</strong></td><td>{new Date(appointment.startsAt).toLocaleString("en-IN")}</td><td><span className={appointment.status === "SCHEDULED" ? "appointment-status scheduled" : "appointment-status"}>{appointment.status}</span></td><td>{appointment.status === "SCHEDULED" ? <button className="cancel-appointment" disabled={busy} onClick={() => void cancel(appointment.id)}>Cancel</button> : "—"}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
