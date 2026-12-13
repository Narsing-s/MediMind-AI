# Implementation roadmap

## Phase 0 — Foundation (current)
- [x] Initialize repository and documentation
- [x] Add responsive dashboard shell
- [x] Add health endpoint
- [x] Add FHIR R4 integration boundary and unit tests
- [x] Add baseline security headers
- [ ] Run CI and validate a production build

## Phase 1 — Identity and tenant foundation
- Authentication and session lifecycle
- Organization/tenant model and isolation tests
- Role and attribute-based authorization
- Consent and access history
- Audit event model and retention strategy

## Phase 2 — Patient administration
- Synthetic patient fixtures
- Patient registration and demographic updates
- Patient portal profile and preferences
- Appointment scheduling and cancellation
- Notifications adapter with mock provider

## Phase 3 — Hospital operations
- OPD queues and encounter workflow
- Admission, transfer, discharge, and bed capacity
- Staff directory, shifts, and task assignment
- Department-specific access policies

## Phase 4 — Diagnostics and medication operations
- Laboratory orders, specimen lifecycle, and report availability
- Pharmacy catalogue and stock ledger
- Medication request/dispense workflow with licensed professional approval
- External LIS/pharmacy integration adapters

## Phase 5 — Finance and administration
- Estimates, invoices, payments, and refunds
- Insurance/claims document workflow
- Reconciliation and reporting
- Staff and hospital operations analytics

## Phase 6 — AI agent platform
- Agent registry and typed capability manifests
- Orchestrator and deterministic policy enforcement
- Human approval inbox
- Provenance, evaluation datasets, prompt-injection tests, and audit integration
- Start with low-risk administrative assistance only

## Phase 7 — Mobile and interoperability
- Android client after API contracts stabilize
- FHIR R4 profiles and conformance validation
- ABDM integration review and approved sandbox testing
- MuleSoft/API gateway connectors where required

## Phase 8 — Production readiness
- Threat modeling and penetration testing
- Clinical hazard analysis and governance
- Privacy impact and legal review
- Backup/restore, disaster recovery, monitoring, incident response
- Independent security and clinical validation

No phase may use real patient data until the required legal, privacy, security, and clinical gates are met.
