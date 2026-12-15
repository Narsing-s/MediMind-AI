import { describe, expect, it } from "vitest";
import { canTransitionOpdVisit } from "./opd-policy";

describe("OPD queue transitions", () => {
  it("allows doctors to call and complete visits", () => {
    expect(canTransitionOpdVisit("DOCTOR", "WAITING", "IN_CONSULTATION")).toBe(true);
    expect(canTransitionOpdVisit("DOCTOR", "IN_CONSULTATION", "COMPLETED")).toBe(true);
  });

  it("allows nurses to cancel waiting visits but not start or complete consultations", () => {
    expect(canTransitionOpdVisit("NURSE", "WAITING", "CANCELLED")).toBe(true);
    expect(canTransitionOpdVisit("NURSE", "WAITING", "IN_CONSULTATION")).toBe(false);
    expect(canTransitionOpdVisit("NURSE", "IN_CONSULTATION", "COMPLETED")).toBe(false);
  });

  it("denies patients and invalid transitions", () => {
    expect(canTransitionOpdVisit("PATIENT", "WAITING", "CANCELLED")).toBe(false);
    expect(canTransitionOpdVisit("DOCTOR", "COMPLETED", "WAITING")).toBe(false);
    expect(canTransitionOpdVisit("DOCTOR", "CANCELLED", "IN_CONSULTATION")).toBe(false);
  });
});
