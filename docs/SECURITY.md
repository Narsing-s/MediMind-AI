# Security and patient-safety baseline

This project is an early software foundation, not a certified or clinically validated healthcare product.

## Data classification
- Development and CI must use generated synthetic records only.
- Do not upload real patient data, screenshots, exports, credentials, or production logs to this repository.
- Patient registration deliberately collects only a name plus optional date of birth and phone in this initial slice. Avoid clinical narratives and unnecessary identifiers.
- Secrets belong in approved secret stores and must never be committed.
- Define retention, deletion, backup, and breach-response policies before processing real data.

## Identity and access
- Better Auth manages email/password credentials and server-side sessions; passwords are hashed by the library.
- Session cookies are HTTP-only, SameSite=Lax, and Secure in production.
- Password minimum length is 12 characters.
- Hospital roles are checked server-side; browser-supplied roles are never authoritative.
- Every tenant data operation validates the session and active membership for the requested organization.
- New registrations receive no hospital membership by default.
- The bootstrap seed is an explicit owner-operated setup step for an already registered account.
- Email verification delivery, MFA, password recovery, invitation expiry, and account lifecycle controls are not yet implemented.

## Tenant isolation
- Patient and appointment tables carry organization scope.
- Patient accounts can query only their own linked profile and appointments.
- Staff access is role-checked in server routes, not inferred from UI visibility.
- Doctor selection is limited to active doctor memberships within the selected organization.
- Audit rows are written in the same database transaction as patient/appointment mutations.
- Add PostgreSQL row-level security before introducing clinical data.
- Cross-tenant access tests are mandatory before production.
- Never trust a tenant ID, role, actor ID, or permission supplied by the browser.

## Audit
- Audit events record actor, organization, action, resource type/identifier, correlation ID, outcome, and timestamp.
- The initial PostgreSQL migration prevents update/delete of audit rows.
- Do not store clinical narratives, passwords, tokens, or unnecessary personal data in audit metadata.
- Restrict access to audit history and define retention/monitoring procedures before production.

## Appointment workflow limits
- Appointment requests from patient accounts remain REQUESTED until staff confirmation.
- Staff can confirm/cancel requests and cancel/complete confirmed visits.
- Patients can cancel only their own pending requests.
- The current slot conflict check only detects an exact timestamp collision for the same doctor. It is not a full scheduling engine and must not be treated as proof of availability.
- No notifications, reminder delivery, payment, triage, or clinical prioritization is implemented.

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
