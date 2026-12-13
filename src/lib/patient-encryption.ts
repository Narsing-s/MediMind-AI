import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey(): Buffer {
  const encoded = process.env.PATIENT_DATA_ENCRYPTION_KEY;
  if (!encoded) throw new Error("PATIENT_DATA_ENCRYPTION_KEY is required.");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("PATIENT_DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  return key;
}

export type SyntheticPatientProfile = {
  givenName: string;
  familyName: string;
  dateOfBirth: string;
};

export function encryptOpaquePayload(payload: unknown): string {
  const iv = randomBytes(12);
  const serialized = JSON.stringify(payload);
  if (typeof serialized !== "string") throw new Error("Payload cannot be serialized.");
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(serialized, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64")).join(".");
}

export function decryptOpaquePayload<T>(value: string): T {
  const [ivPart, tagPart, ciphertextPart, extra] = value.split(".");
  if (!ivPart || !tagPart || !ciphertextPart || extra) throw new Error("Invalid encrypted payload.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextPart, "base64")),
    decipher.final()
  ]).toString("utf8");
  return JSON.parse(plaintext) as T;
}

export function encryptPatientProfile(profile: SyntheticPatientProfile): string {
  return encryptOpaquePayload(profile);
}

export function decryptPatientProfile(value: string): SyntheticPatientProfile {
  const parsed = decryptOpaquePayload<unknown>(value);
  if (!parsed || typeof parsed !== "object" || !("givenName" in parsed) || !("familyName" in parsed) || !("dateOfBirth" in parsed)) {
    throw new Error("Invalid patient profile payload.");
  }
  return parsed as SyntheticPatientProfile;
}
