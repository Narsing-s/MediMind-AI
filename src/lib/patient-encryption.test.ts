import { afterEach, describe, expect, it } from "vitest";
import { decryptPatientProfile, encryptPatientProfile } from "./patient-encryption";

const previousKey = process.env.PATIENT_DATA_ENCRYPTION_KEY;

afterEach(() => {
  if (previousKey === undefined) delete process.env.PATIENT_DATA_ENCRYPTION_KEY;
  else process.env.PATIENT_DATA_ENCRYPTION_KEY = previousKey;
});

describe("patient profile encryption", () => {
  it("round-trips a synthetic profile with AES-256-GCM", () => {
    process.env.PATIENT_DATA_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    const profile = { givenName: "Demo", familyName: "Patient", dateOfBirth: "1990-01-01" };
    const encrypted = encryptPatientProfile(profile);
    expect(encrypted).not.toContain("Demo");
    expect(decryptPatientProfile(encrypted)).toEqual(profile);
  });

  it("rejects tampered ciphertext", () => {
    process.env.PATIENT_DATA_ENCRYPTION_KEY = Buffer.alloc(32, 8).toString("base64");
    const encrypted = encryptPatientProfile({ givenName: "Synthetic", familyName: "Person", dateOfBirth: "1990-01-01" });
    const [iv, tag, payload] = encrypted.split(".");
    const changed = payload.slice(0, -2) + (payload.endsWith("AA") ? "BB" : "AA");
    expect(() => decryptPatientProfile([iv, tag, changed].join("."))).toThrow();
  });

  it("rejects missing or invalid encryption keys", () => {
    delete process.env.PATIENT_DATA_ENCRYPTION_KEY;
    expect(() => encryptPatientProfile({ givenName: "A", familyName: "B", dateOfBirth: "1990-01-01" })).toThrow();
    process.env.PATIENT_DATA_ENCRYPTION_KEY = Buffer.alloc(8).toString("base64");
    expect(() => encryptPatientProfile({ givenName: "A", familyName: "B", dateOfBirth: "1990-01-01" })).toThrow();
  });
});
