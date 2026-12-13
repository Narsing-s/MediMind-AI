import { describe, expect, it } from "vitest";
import { FHIR_RELEASE, isAllowedFhirResource } from "./fhir";
describe("FHIR integration boundary", () => {
  it("declares FHIR R4", () => { expect(FHIR_RELEASE).toBe("4.0.1"); });
  it("accepts supported resource envelopes", () => {
    expect(isAllowedFhirResource({ resourceType: "Patient", id: "synthetic-1" })).toBe(true);
  });
  it("rejects unsupported resource types and malformed values", () => {
    expect(isAllowedFhirResource({ resourceType: "Claim" })).toBe(false);
    expect(isAllowedFhirResource(null)).toBe(false);
    expect(isAllowedFhirResource({ resourceType: "Patient", id: 42 })).toBe(false);
  });
});
