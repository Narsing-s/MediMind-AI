"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Organization = { id: string; name: string; role: string };
type Patient = { id: string; medicalRecordNumber: string; fullName: string; createdAt: string };
type Provider = { id: string; name: string };
type Appointment = {
  id: string; scheduledAt: string; visitType: string; status: string;
  patient: { id: string; fullName: string; medicalRecordNumber?: string };
  provider?: { id: string; name: string } | null;
};

const canWritePatients = (role: string) => ["HOSPITAL_ADMIN", "DOCTOR"].includes(role);
const canReadPatients = (role: string) => ["HOSPITAL_ADMIN", "DOCTOR", "NURSE", "PHARMACIST", "LAB_TECHNICIAN", "BILLING_STAFF", "PATIENT"].includes(role);
const canWriteAppointments = (role: string) => ["HOSPITAL_ADMIN", "DOCTOR", "NURSE", "PATIENT"].includes(role);
const visitLabels: Record<string, string> = { CONSULTATION: "Consultation", FOLLOW_UP: "Follow-up", GENERAL: "General visit" };

export function PatientOperations({ organizations }: { organizations: Organization[] }) {
  const [organizationId, setOrganizationId] = useState(organizations[0]?.id ?? "");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providerUserId, setProviderUserId] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [visitType, setVisitType] = useState("CONSULTATION");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const organization = useMemo(() => organizations.find(item => item.id === organizationId), [organizations, organizationId]);

  const refresh = useCallback(async () => {
    if (!organizationId) return;
    const [patientResponse, appointmentResponse, providerResponse] = await Promise.all([
      fetch(`/api/patients?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" }),
      fetch(`/api/appointments?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" }),
      fetch(`/api/providers?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" })
    ]);
    if (patientResponse.ok) {
      const data = await patientResponse.json() as { patients: Patient[] };
      setPatients(data.patients);
      setSelectedPatient(current => current || data.patients[0]?.id || "");
    }
    if (appointmentResponse.ok) {
      const data = await appointmentResponse.json() as { appointments: Appointment[] };
      setAppointments(data.appointments);
    }
    if (providerResponse.ok) {
      const data = await providerResponse.json() as { providers: Provider[] };
      setProviders(data.providers);
    }
  }, [organizationId]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/patients", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, fullName, ...(dateOfBirth ? { dateOfBirth } : {}), ...(phone ? { phone } : {}) })
      });
      const data = await response.json() as { patient?: Patient; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to register patient.");
      setFullName(""); setDateOfBirth(""); setPhone("");
      setMessage(`Patient registered. Medical record number: ${data.patient?.medicalRecordNumber ?? "created"}`);
      await refresh();
      if (data.patient?.id) setSelectedPatient(data.patient.id);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to register patient."); }
    finally { setBusy(false); }
  }

  async function createAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/appointments", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, patientId: selectedPatient, scheduledAt: new Date(scheduledAt).toISOString(), visitType, ...(providerUserId ? { providerUserId } : {}) })
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to create appointment.");
      setMessage(organization?.role === "PATIENT" ? "Appointment request submitted for hospital confirmation." : "Appointment scheduled.");
      setScheduledAt("");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to create appointment."); }
    finally { setBusy(false); }
  }

  async function changeAppointmentStatus(appointmentId: string, status: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/appointments/${encodeURIComponent(appointmentId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId, status }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to update appointment.");
      setMessage("Appointment status updated."); await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to update appointment."); }
    finally { setBusy(false); }
  }

  if (!organizations.length) return null;
  const role = organization?.role ?? "";
  const showPatientForm = canWritePatients(role) || (role === "PATIENT" && patients.length === 0);
  const showPatientList = canReadPatients(role);
  const showAppointmentForm = canWriteAppointments(role);

  return <section className="patient-ops" aria-label="Patient and appointment operations">
    <div className="ops-heading"><div><span className="eyebrow">PATIENT ADMINISTRATION</span><h2>Patient & appointment desk</h2><p>Early workflow using minimum registration details and synthetic test data.</p></div>
      {organizations.length > 1 && <label className="org-picker">Hospital<select value={organizationId} onChange={event => { setOrganizationId(event.target.value); setSelectedPatient(""); setProviderUserId(""); setMessage(""); }} aria-label="Select hospital">{organizations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    </div>
    {message && <p className="ops-message" role="status">{message}</p>}
    <div className="ops-grid">
      {showPatientForm && <article className="ops-card"><div className="ops-card-title"><span className="module-icon">＋</span><div><h3>{role === "PATIENT" ? "Create my patient profile" : "Register a patient"}</h3><p>Only required information is collected.</p></div></div>
        <form className="ops-form" onSubmit={createPatient}>
          <label>Full name<input required minLength={2} maxLength={100} value={fullName} onChange={e => setFullName(e.target.value)} /></label>
          <label>Date of birth <small>(optional)</small><input type="date" max={new Date().toISOString().slice(0,10)} value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} /></label>
          <label>Phone <small>(optional)</small><input type="tel" maxLength={20} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91" /></label>
          <button className="ops-submit" disabled={busy}>{busy ? "Saving…" : "Save patient profile"}</button>
        </form>
      </article>}
      {showAppointmentForm && <article className="ops-card"><div className="ops-card-title"><span className="module-icon">◷</span><div><h3>{role === "PATIENT" ? "Request an appointment" : "Schedule an appointment"}</h3><p>{role === "PATIENT" ? "Your hospital must confirm the request." : "Choose a patient and future appointment time."}</p></div></div>
        <form className="ops-form" onSubmit={createAppointment}>
          <label>Patient<select required value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}><option value="">Select patient</option>{patients.map(patient => <option key={patient.id} value={patient.id}>{patient.fullName} · {patient.medicalRecordNumber}</option>)}</select></label>
          <label>Doctor <small>(optional)</small><select value={providerUserId} onChange={e => setProviderUserId(e.target.value)}><option value="">Assign later</option>{providers.map(provider => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select></label>
          <label>Date and time<input type="datetime-local" required value={scheduledAt} min={new Date(Date.now()+60*60*1000).toISOString().slice(0,16)} onChange={e => setScheduledAt(e.target.value)} /></label>
          <label>Visit type<select value={visitType} onChange={e => setVisitType(e.target.value)}><option value="CONSULTATION">Consultation</option><option value="FOLLOW_UP">Follow-up</option><option value="GENERAL">General visit</option></select></label>
          <button className="ops-submit" disabled={busy || !patients.length || !selectedPatient}>{busy ? "Saving…" : role === "PATIENT" ? "Request appointment" : "Schedule appointment"}</button>
          {!patients.length && <small className="ops-hint">Register a patient profile before scheduling.</small>}
        </form>
      </article>}
    </div>
    {showPatientList && <article className="ops-card ops-list"><div className="ops-card-title"><span className="module-icon">♡</span><div><h3>Patient directory</h3><p>{patients.length} patient profile{patients.length === 1 ? "" : "s"} available in this hospital.</p></div></div>
      {patients.length ? <div className="ops-table">{patients.map(patient => <div className="ops-row" key={patient.id}><div><strong>{patient.fullName}</strong><small>{patient.medicalRecordNumber}</small></div><span>{new Date(patient.createdAt).toLocaleDateString()}</span></div>)}</div> : <p className="ops-empty">No patient profiles available yet.</p>}
    </article>}
    <article className="ops-card ops-list"><div className="ops-card-title"><span className="module-icon">▦</span><div><h3>Appointments</h3><p>Requests and scheduled visits for the selected hospital.</p></div></div>
      {appointments.length ? <div className="ops-table">{appointments.map(appointment => <div className="ops-row" key={appointment.id}><div><strong>{appointment.patient.fullName}</strong><small>{visitLabels[appointment.visitType] ?? appointment.visitType} · {appointment.provider?.name ?? "Provider to be assigned"}</small></div><div className="ops-date"><strong>{new Date(appointment.scheduledAt).toLocaleDateString()}</strong><small>{new Date(appointment.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {appointment.status}</small><div className="ops-row-actions">{appointment.status === "REQUESTED" && role === "PATIENT" && <button type="button" disabled={busy} onClick={() => void changeAppointmentStatus(appointment.id, "CANCELLED")}>Cancel request</button>}{appointment.status === "REQUESTED" && role !== "PATIENT" && ["HOSPITAL_ADMIN", "DOCTOR", "NURSE"].includes(role) && <><button type="button" disabled={busy} onClick={() => void changeAppointmentStatus(appointment.id, "CONFIRMED")}>Confirm</button><button type="button" disabled={busy} onClick={() => void changeAppointmentStatus(appointment.id, "CANCELLED")}>Cancel</button></>}{appointment.status === "CONFIRMED" && ["HOSPITAL_ADMIN", "DOCTOR", "NURSE"].includes(role) && <><button type="button" disabled={busy} onClick={() => void changeAppointmentStatus(appointment.id, "COMPLETED")}>Complete</button><button type="button" disabled={busy} onClick={() => void changeAppointmentStatus(appointment.id, "CANCELLED")}>Cancel</button></>}</div></div></div>)}</div> : <p className="ops-empty">No appointments yet.</p>}
    </article>
    <p className="ops-disclaimer">Development workflow only. Not for real patient information or clinical decision-making. Appointment availability is not a live hospital schedule.</p>
  </section>;
}
