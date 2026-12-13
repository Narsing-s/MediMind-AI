import { describe, expect, it } from "vitest";
import { hasPermission, isHospitalRole } from "./permissions";

describe("hospital authorization policy", () => {
  it("grants organization administration only to hospital admins", () => {
    expect(hasPermission("HOSPITAL_ADMIN", "organization:manage")).toBe(true);
    expect(hasPermission("DOCTOR", "organization:manage")).toBe(false);
    expect(hasPermission("PATIENT", "organization:manage")).toBe(false);
  });

  it("separates department capabilities", () => {
    expect(hasPermission("PHARMACIST", "pharmacy:manage")).toBe(true);
    expect(hasPermission("PHARMACIST", "billing:manage")).toBe(false);
    expect(hasPermission("LAB_TECHNICIAN", "laboratory:manage")).toBe(true);
    expect(hasPermission("LAB_TECHNICIAN", "clinical:write")).toBe(false);
  });

  it("does not allow patients to access staff-wide records", () => {
    expect(hasPermission("PATIENT", "own-record:read")).toBe(true);
    expect(hasPermission("PATIENT", "patient:read")).toBe(false);
    expect(hasPermission("PATIENT", "clinical:read")).toBe(false);
  });

  it("rejects unknown roles", () => {
    expect(isHospitalRole("ROOT")).toBe(false);
    expect(isHospitalRole("DOCTOR")).toBe(true);
  });
});
