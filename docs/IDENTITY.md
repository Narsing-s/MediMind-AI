# Identity, roles and hospital tenancy

## Local setup (free, local-only)
1. Copy `.env.example` to `.env` and generate a unique `BETTER_AUTH_SECRET` with `openssl rand -base64 32`.
2. Start PostgreSQL locally: `docker compose up -d`.
3. Install packages: `npm install`.
4. Generate Prisma Client: `npm run db:generate`.
5. Apply schema: `npm run db:deploy` (or `npm run db:migrate` during schema development).
6. Start the web app: `npm run dev`.
7. Register the intended administrator at `/sign-in`.
8. Set the bootstrap organization values in the local environment, then run `npm run db:seed` once to assign that existing account the hospital-admin role.

The bootstrap script never creates a password or grants admin to an unregistered account. Protect the local environment file and database volume.

## Authentication
Better Auth provides email/password authentication, server-side sessions, and secure cookie configuration. Passwords must be at least 12 characters. Production must set a unique random secret and HTTPS origin. Email verification and password-reset delivery require a configured mail provider and must be enabled before production.

## Tenant model
- An Organization represents one hospital or legally distinct tenant.
- Membership links a user to an organization and an explicit role.
- A user may belong to multiple organizations.
- All future patient and clinical data tables must include organization scope.
- Every server operation must authenticate the session and confirm active membership before reading or changing tenant data.
- Never accept a role, actor ID, or tenant permission from the browser as authority.

## Roles
Hospital admin, doctor, nurse, pharmacist, laboratory technician, billing staff, and patient. Authorization is deny-by-default and uses a server-side permission matrix. UI visibility is not authorization.

## Audit events
AuditEvent captures actor, organization, action, resource type/identifier, correlation ID, outcome, and timestamp. The initial PostgreSQL migration blocks update/delete on audit rows. Do not place clinical narratives, passwords, tokens, or unnecessary personal data in audit metadata.

## Important limitations
This is an initial identity and membership foundation, not production-grade hospital IAM. It does not yet include email verification delivery, MFA, SSO, account recovery workflows, invitation lifecycle, database row-level security for future clinical tables, formal access recertification, or independent penetration testing. The current organization membership helper is the mandatory server-side gate; future data repositories must centralize tenant filters and add cross-tenant integration tests.

No real patient information may be entered until the complete security, privacy, clinical governance, and legal release gates are satisfied.


## Synthetic patient and appointment workflow (development only)
1. Generate a separate 32-byte encryption key: `openssl rand -base64 32`.
2. Set `PATIENT_DATA_ENCRYPTION_KEY` in your local `.env`; never reuse the authentication secret.
3. Set `MEDIMIND_ENABLE_SYNTHETIC_PATIENTS=true` only in a local development environment.
4. Apply the patient migration: `npm run db:deploy`, then regenerate the Prisma client: `npm run db:generate`.
5. Ensure the PostgreSQL migration owner can create the `medimind_app` non-login role. The runtime database connection must be permitted to `SET ROLE medimind_app`; it must not connect as a superuser.
6. Sign in as a hospital administrator, doctor, or nurse with an active hospital membership. Open Patient services to create fictional records, then Appointments to schedule/cancel fictional visits.

Patient profile payloads are encrypted using AES-256-GCM before persistence. Patient and appointment tables use PostgreSQL row-level security, and tenant-scoped operations switch to the restricted `medimind_app` role and set a transaction-local organization context. These protections are a development baseline, not an independently audited production control.

The API refuses all patient and appointment operations in production. Do not use real patient names, dates, identifiers, contact details, clinical notes, or any other real health information. The scheduling workflow does not implement clinician availability, patient identity linking, reminders, clinical triage, or treatment.
