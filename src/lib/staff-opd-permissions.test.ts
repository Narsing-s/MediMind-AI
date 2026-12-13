import { describe, expect, it } from "vitest";
import { hasPermission } from "./permissions";

describe("staff and OPD authorization", () => {
  it("limits staff profile management to hospital administrators", () => {
    expect(hasPermission("HOSPITAL_ADMIN", "staff:manage")).toBe(true);
    expect(hasPermission("DOCTOR", "staff:manage")).toBe(false);
    expect(hasPermission("NURSE", "staff:manage")).toBe(false);
    expect(hasPermission("PATIENT", "staff:manage")).toBe(false);
  });

  it("allows doctors and nurses to operate the OPD queue", () => {
    for (const role of ["HOSPITAL_ADMIN", "DOCTOR", "NURSE"] as const) {
      expect(hasPermission(role, "opd:read")).toBe(true);
      expect(hasPermission(role, "opd:write")).toBe(true);
    }
  });

  it("denies OPD access to patient and non-clinical department roles", () => {
    for (const role of ["PATIENT", "PHARMACIST", "LAB_TECHNICIAN", "BILLING_STAFF"] as const) {
      expect(hasPermission(role, "opd:read")).toBe(false);
      expect(hasPermission(role, "opd:write")).toBe(false);
    }
  });
});
