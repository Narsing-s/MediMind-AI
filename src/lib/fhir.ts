/**
 * FHIR R4 integration boundary. No network requests or patient data storage.
 * Production adapters must enforce endpoint allowlists, OAuth scopes, consent,
 * tenant isolation, audit logging, and server-side validation.
 */
export const FHIR_RELEASE = "4.0.1" as const;
export type FhirResourceType = "Patient" | "Practitioner" | "Appointment" | "Encounter" | "Observation" | "ServiceRequest" | "MedicationRequest" | "Location" | "Organization";
export interface FhirReference { reference: string; display?: string }
export interface FhirResourceEnvelope { resourceType: FhirResourceType; id?: string }
const allowedResourceTypes = new Set<FhirResourceType>(["Patient","Practitioner","Appointment","Encounter","Observation","ServiceRequest","MedicationRequest","Location","Organization"]);
export function isAllowedFhirResource(value: unknown): value is FhirResourceEnvelope {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.resourceType === "string"
    && allowedResourceTypes.has(candidate.resourceType as FhirResourceType)
    && (candidate.id === undefined || typeof candidate.id === "string");
}
