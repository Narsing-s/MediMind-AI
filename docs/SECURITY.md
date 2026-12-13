# Security and patient-safety baseline

This project is an early software foundation, not a certified or clinically validated healthcare product.

## Data classification
- Development and CI must use generated synthetic records only.
- Do not upload real patient data, screenshots, exports, credentials, or production logs to this repository.
- Secrets belong in approved secret stores and must never be committed.
- Define retention, deletion, backup, and breach-response policies before processing real data.

## Access control
- Enforce authorization on the server for every resource and action.
- Scope every query by organization/tenant and the authenticated subject's permissions.
- Apply least privilege, deny by default, and separate patient, clinician, nurse, pharmacist, laboratory, billing, and administrator roles.
- Do not rely on hidden UI controls as access control.
- Require step-up authentication for sensitive administrative operations where supported.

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
- Secure, HTTP-only, SameSite cookies; CSRF protection where applicable; rate limits and abuse monitoring.
- Content Security Policy and security headers reviewed before production.
- Input validation at trust boundaries and parameterized database queries.
- Dependency scanning, secret scanning, SAST, backups, restore tests, and incident response drills.
- Audit events must be tamper-evident and access-controlled.

## India-specific review
Before any real deployment, obtain legal, security, clinical, and privacy review for applicable Indian requirements, including the Digital Personal Data Protection Act and rules, applicable health-sector requirements, and ABDM participation/interoperability specifications. Do not claim compliance solely because FHIR is supported.

## Release gate
A production release is blocked until identity, authorization, tenant isolation, consent, audit, encryption, backup/restore, penetration testing, clinical governance, and legal review have been independently validated.
