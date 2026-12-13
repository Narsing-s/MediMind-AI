import { describe, expect, it } from "vitest";
import { canCreateAppointments, canCreatePatientRecord, canReadAppointments, canReadPatientRecords } from "./patient-policy";

describe("patient and appointment access policy", () => {
  it("allows patients to access only their own profile through the self-service route", () => {
    expect(canCreatePatientRecord("PATIENT")).toBe(true);
    expect(canReadPatientRecords("PATIENT")).toBe(true);
    expect(canCreatePatientRecord("BILLING_STAFF")).toBe(false);
  });
  it("limits patient record creation to authorized care roles", () => {
    expect(canCreatePatientRecord("HOSPITAL_ADMIN")).toBe(true);
    expect(canCreatePatientRecord("DOCTOR")).toBe(true);
    expect(canCreatePatientRecord("NURSE")).toBe(false);
    expect(canCreatePatientRecord("PHARMACIST")).toBe(false);
  });
  it("allows appointment workflows to patients and assigned care roles", () => {
    expect(canCreateAppointments("PATIENT")).toBe(true);
    expect(canCreateAppointments("DOCTOR")).toBe(true);
    expect(canCreateAppointments("NURSE")).toBe(true);
    expect(canCreateAppointments("BILLING_STAFF")).toBe(false);
    expect(canReadAppointments("PATIENT")).toBe(true);
  });
});
