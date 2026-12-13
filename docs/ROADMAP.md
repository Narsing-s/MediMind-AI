# Implementation roadmap

## Phase 0 — Foundation
- [x] Initialize repository and documentation
- [x] Add responsive dashboard shell
- [x] Add health endpoint and security headers
- [x] Add FHIR R4 integration boundary and unit tests
- [x] Add CI workflow

## Phase 1 — Identity and tenant foundation
- [x] Add Better Auth email/password and server-side sessions
- [x] Add PostgreSQL/Prisma user, organization, and membership models
- [x] Add hospital roles and deny-by-default permission matrix
- [x] Add server-side active-membership guard
- [x] Add append-only audit event schema and writer
- [x] Add local-only database setup and explicit admin bootstrap
- [ ] Add email verification and secure password recovery delivery
- [ ] Add MFA and session/device management
- [ ] Add invitation and membership lifecycle
- [ ] Add PostgreSQL row-level security for all tenant-owned clinical tables
- [ ] Add cross-tenant integration tests and independent security review

## Phase 2 — Patient administration and appointments (initial slice implemented)
- [x] Tenant-scoped patient profiles and generated medical record numbers
- [x] Patient self-service profile creation for linked patient accounts
- [x] Patient directory access restricted by role and tenant
- [x] Appointment request and staff scheduling endpoints
- [x] Doctor directory scoped to active hospital memberships
- [x] Appointment confirmation, cancellation, and completion transitions
- [x] Audit events committed atomically with patient/appointment writes
- [ ] Patient profile update and correction workflow
- [ ] Consent capture, guardian/dependent support, and identity verification
- [ ] Clinic hours, slot duration, provider leave, and robust conflict detection
- [ ] Notifications adapter and reminders (mock provider first)
- [ ] Pagination, search, export controls, and retention workflow

## Phase 3 — Hospital operations
- [ ] OPD queues and encounter workflow
- [ ] Admission, transfer, discharge, and bed capacity
- [ ] Staff directory, shifts, and task assignment
- [ ] Department-specific access policies

## Phase 4 — Diagnostics and medication operations
- [ ] Laboratory orders, specimen lifecycle, and report availability
- [ ] Pharmacy catalogue and stock ledger
- [ ] Medication request/dispense workflow with licensed professional approval
- [ ] External LIS/pharmacy integration adapters

## Phase 5 — Finance and administration
- [ ] Estimates, invoices, payments, and refunds
- [ ] Insurance/claims document workflow
- [ ] Reconciliation and reporting
- [ ] Staff and hospital operations analytics

## Phase 6 — AI agent platform
- [ ] Agent registry and typed capability manifests
- [ ] Orchestrator and deterministic policy enforcement
- [ ] Human approval inbox
- [ ] Provenance, evaluation datasets, prompt-injection tests, and audit integration
- [ ] Start with low-risk administrative assistance only

## Phase 7 — Mobile and interoperability
- [ ] Android client after API contracts stabilize
- [ ] FHIR R4 profiles and conformance validation
- [ ] ABDM integration review and approved sandbox testing
- [ ] MuleSoft/API gateway connectors where required

## Phase 8 — Production readiness
- [ ] Threat modeling and penetration testing
- [ ] Clinical hazard analysis and governance
- [ ] Privacy impact and legal review
- [ ] Backup/restore, disaster recovery, monitoring, incident response
- [ ] Independent security and clinical validation

No phase may use real patient data until the required legal, privacy, security, and clinical gates are met.
