# Security and patient-safety baseline

This project is an early software foundation, not a certified or clinically validated healthcare product.

## Data classification
- Development and CI must use generated synthetic records only.
- Do not upload real patient data, screenshots, exports, credentials, or production logs to this repository.
- Secrets belong in approved secret stores and must never be committed.
- Define retention, deletion, backup, and breach-response policies before processing real data.

## Identity and access
- Better Auth manages email/password credentials and server-side sessions; passwords are hashed by the library.
- Session cookies are HTTP-only, SameSite=Lax, and Secure in production.
- Password minimum length is 12 characters.
- Hospital roles are checked server-side; browser-supplied roles are never authoritative.
- Every tenant data operation must validate the session and active membership for the requested organization.
- New registrations receive no hospital membership by default.
- The bootstrap seed is an explicit owner-operated setup step for an already registered account.
- Email verification delivery, MFA, password recovery, invitation expiry, and account lifecycle controls are not yet implemented.

## Tenant isolation
- Every future patient/clinical data model must include organization scope.
- Query all tenant data through server-side repositories that require an authenticated membership context.
- Add PostgreSQL row-level security before any clinical data is introduced.
- Cross-tenant access tests are mandatory before production.
- Never trust a tenant ID, role, actor ID, or permission supplied by the browser.

## Audit
- Audit events record actor, organization, action, resource type/identifier, correlation ID, outcome, and timestamp.
- The initial PostgreSQL migration prevents update/delete of audit rows.
- Do not store clinical narratives, passwords, tokens, or unnecessary personal data in audit metadata.
- Restrict access to audit history and define retention/monitoring procedures before production.

## Clinical safety
- No autonomous diagnosis, prescribing, medication changes, treatment recommendations, or emergency triage.
- Clinical drafts and summaries require review by an authorized clinician.
- Medication and order workflows must validate identity, allergies, interactions, dosage, and local policy through approved clinical systems; this repository does not implement those checks yet.
- Emergency and deterioration scenarios must direct users to qualified human staff and local emergency procedures.

## AI safety
- Treat user text, uploaded documents, retrieved records, and FHIR payloads as untrusted input.
- Use typed tool schemas and server-side policy checks.
- Minimize context sent to models; redact identifiers unless strictly necessary and approved.
- Never allow model output to grant permissions or choose an unbounded URL/tool target.
- Require explicit human approval for consequential or irreversible actions.
- Log agent identity, requester, purpose, tool, resource scope, approval, outcome, and correlation ID without logging unnecessary sensitive content.

## Technical controls
- TLS for all network traffic and encryption at rest for databases/backups.
- Secure cookies, CSRF/origin checks, rate limits and abuse monitoring.
- Content Security Policy and security headers reviewed before production.
- Input validation at trust boundaries and parameterized database queries.
- Dependency scanning, secret scanning, SAST, backups, restore tests, and incident response drills.
- Audit events must be tamper-evident and access-controlled.

## India-specific review
Before any real deployment, obtain legal, security, clinical, and privacy review for applicable Indian requirements, including the Digital Personal Data Protection Act and rules, applicable health-sector requirements, and ABDM participation/interoperability specifications. Do not claim compliance solely because FHIR is supported.

## Release gate
A production release is blocked until identity, MFA, verification/recovery, authorization, tenant isolation/RLS, consent, audit, encryption, backup/restore, penetration testing, clinical governance, and legal review have been independently validated.


## Synthetic patient administration boundary
The patient directory and appointment scheduler are local synthetic-data features only. They are disabled by default, and server handlers return not-found in production regardless of environment flags. Every create request must explicitly identify its payload as synthetic. The current data model is not approved for real patient records.

Patient profile payloads use AES-256-GCM encryption with a separate 32-byte key. The record number remains visible to database operators and must itself be a fictional test value. The key must be managed separately from the authentication secret and never committed.

Patient and appointment tables enforce PostgreSQL row-level security for the dedicated non-login `medimind_app` role. Queries execute inside a transaction that sets a local organization context. The application connection must have permission to assume that restricted role; production deployment must use a non-superuser connection and independently verify that the role cannot bypass RLS. The migration owner needs permission to create the role and policies.

This implementation does not yet provide verified patient identity, consent, patient-to-account linkage, retention/deletion controls, clinical access certification, encryption-key rotation, clinician scheduling/conflict checks, or independent security review. These are required before considering real patient data.


## Synthetic staff and OPD workflow boundary
- Staff profiles can be created only by an authenticated hospital administrator for an existing active doctor or nurse membership in the same organization.
- This profile is a directory record, not professional credential verification, licence validation, privileging, or employment verification.
- OPD check-in is available only to hospital administrators, doctors, and nurses. Patient and non-clinical roles cannot read or modify the queue.
- Queue transitions are explicitly constrained: a doctor or hospital administrator may call a waiting visit and complete an in-consultation visit; a nurse may cancel a waiting visit but cannot mark a consultation as started or completed.
- A database partial unique index prevents concurrent active OPD visits for the same patient on the same UTC service day.
- Queue order is based on check-in time. Queue tokens are identifiers, not clinical priority scores.
- The OPD queue must never be used for emergency triage, deterioration detection, clinical prioritization, or treatment decisions.
- Staff profile and OPD writes append audit events inside the same database transaction as the change.
- These screens and APIs remain synthetic-only, disabled by default, and unavailable in production.
