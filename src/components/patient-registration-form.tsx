"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function PatientRegistrationForm({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      organizationId,
      recordNumber: String(form.get("recordNumber") ?? ""),
      givenName: String(form.get("givenName") ?? ""),
      familyName: String(form.get("familyName") ?? ""),
      dateOfBirth: String(form.get("dateOfBirth") ?? ""),
      synthetic: true
    };
    try {
      const response = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to register demo patient.");
      formElement.reset();
      setMessage("Synthetic patient registered.");
      router.refresh();
    } catch (reason) {
      setError(true);
      setMessage(reason instanceof Error ? reason.message : "Unable to register demo patient.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="patient-form-card">
    <div className="patient-card-heading"><div><span className="eyebrow">NEW DEMO RECORD</span><h2>Register a patient</h2></div><span className="synthetic-chip">Synthetic only</span></div>
    <form className="patient-form" onSubmit={submit}>
      <label>Hospital record number<input name="recordNumber" placeholder="DEMO-0001" minLength={3} maxLength={32} pattern="[A-Za-z0-9-]+" required /></label>
      <div className="patient-form-row">
        <label>Given name<input name="givenName" placeholder="Demo" maxLength={60} required /></label>
        <label>Family name<input name="familyName" placeholder="Patient" maxLength={60} required /></label>
      </div>
      <label>Date of birth<input name="dateOfBirth" type="date" max={new Date().toISOString().slice(0,10)} required /></label>
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Registering…" : "Register synthetic patient"}</button>
      {message && <p className={error ? "patient-feedback error" : "patient-feedback"} role="status">{message}</p>}
    </form>
    <p className="patient-form-footnote">Use fictional names and dates only. This development feature is disabled in production.</p>
  </section>;
}
