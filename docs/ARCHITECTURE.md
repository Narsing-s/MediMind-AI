# MediMind AI architecture

## Design principles
1. Patient safety before automation.
2. Human accountability for clinical decisions.
3. Least privilege and tenant isolation by default.
4. Interoperability through explicit, versioned adapters.
5. Synthetic data in development and automated tests.
6. Modular services with observable, auditable workflows.

## Logical components

- **Experience layer:** patient portal, clinician workspace, nursing workspace, department consoles, administration console, and mobile client.
- **Identity and policy layer:** authentication, role/attribute-based authorization, consent, organization/tenant context, and session controls.
- **Application services:** patient administration, appointments, encounters, admissions, bed management, laboratory, pharmacy inventory, billing, insurance, staff operations, and discharge coordination.
- **AI coordination layer:** request classifier, orchestrator, bounded domain agents, retrieval adapter, tool policy engine, approval queue, and audit recorder.
- **Interoperability layer:** HL7 FHIR R4 adapters and organization-specific API connectors. MuleSoft can be used as an integration gateway without coupling domain logic to a vendor.
- **Data layer:** PostgreSQL for operational data, object storage for approved documents, append-only audit events, and explicit retention policies.

## Agent contract

Every agent must declare:
- purpose and permitted task types;
- allowed tools and resource scopes;
- input/output schema and provenance;
- whether a human approval is required;
- timeout, retry, and idempotency behavior;
- audit event fields and failure handling.

Agents must not invent records, bypass authorization, or execute high-impact clinical actions. A language model is not an authorization system.

## Suggested bounded agents

Patient navigation, appointment coordination, admission coordination, laboratory workflow coordination, pharmacy stock assistant, billing document assistant, staff task coordinator, and administrative reporting assistant.

Clinical documentation support may prepare drafts for clinician review. It must not independently diagnose, prescribe, modify treatment, or interpret emergencies.

## FHIR R4 mapping

Use FHIR resources only through validated adapters and organization-approved profiles. Initial resource candidates:
- Patient, RelatedPerson, Practitioner, Organization, Location
- Appointment, Encounter, Schedule, Slot
- ServiceRequest, Specimen, Observation, DiagnosticReport
- Medication, MedicationRequest, MedicationDispense
- Coverage, Claim, Invoice

A FHIR resource type allowlist is not sufficient validation for production. Validate profiles, references, terminology, authorization, consent, and provenance.

## Deployment topology

Start with a single Next.js web application and a separately deployable API boundary. Add the Android client after stable API contracts exist. Prefer free/open-source local development and CI. Any hosted service must be checked for free-tier limits, data residency, backup, access control, and healthcare suitability before use.
