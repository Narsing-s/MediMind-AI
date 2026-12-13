# MediMind AI

An open-source, privacy-first hospital operations platform foundation for patients, clinicians, and hospital teams.

> **Development status:** Early foundation. This repository is not a medical device, EHR replacement, or clinically validated system. Use synthetic data only. Do not enter real patient information.

## Current foundation

- Responsive hospital operations dashboard.
- Synthetic-only patient directory and appointment scheduling.
- Hospital administrator staff profiles for active doctor and nurse memberships.
- OPD patient check-in, queue ordering, and role-gated queue transitions.
- Email/password authentication with Better Auth and server-managed sessions.
- PostgreSQL + Prisma schema for users, organizations, memberships, and audit events.
- Hospital role/permission policy with deny-by-default checks.
- Server-side organization membership guard.
- Append-only audit event migration trigger.
- HL7 FHIR R4 integration boundary.
- Free local PostgreSQL development using Docker Compose.

## Local development

Requirements: Node.js 20+, npm, and Docker Compose.

1. Copy `.env.example` to `.env`.
2. Replace `BETTER_AUTH_SECRET` with a fresh value from `openssl rand -base64 32`.
3. Start the local database: `docker compose up -d`.
4. Install dependencies: `npm install`.
5. Validate the schema and generate Prisma Client: `npm run db:validate && npm run db:generate`.
6. Apply migrations: `npm run db:deploy`.
7. Start the app: `npm run dev`.
8. Open `http://localhost:3000/sign-in` and register the intended administrator.
9. Configure the three `BOOTSTRAP_*` values in `.env`, then run `npm run db:seed` to create the demo hospital and grant admin membership to that already-registered account.

New accounts have no hospital access until an administrator explicitly provisions an active membership. The bootstrap seed must only be run by the trusted project/hospital owner.

## Staff and OPD workflows (synthetic only)

- `/staff` — hospital administrators create directory profiles for existing active doctor and nurse memberships.
- `/opd` — doctors, nurses and hospital administrators check in synthetic patients, view the daily chronological queue, call the next patient, and complete or cancel queue visits.
- `GET/POST /api/staff` — hospital-admin-only staff profile directory and provisioning.
- `GET/POST/PATCH /api/opd` — role-checked OPD queue operations.

The OPD token is unique but not a numbered ticket. Queue position is derived from check-in order. A database partial unique index prevents concurrent active OPD check-ins for the same patient and service day. The workflow is not clinical triage, emergency prioritization, clinician credential verification, or a production hospital queue.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security and patient-safety requirements](docs/SECURITY.md)
- [Identity and tenant onboarding](docs/IDENTITY.md)
- [Implementation roadmap](docs/ROADMAP.md)

## Planned platforms

- Web: Next.js + TypeScript
- Android: React Native / Expo after API contracts stabilize
- API: Node.js route/service boundary
- Data: PostgreSQL
- Interoperability: HL7 FHIR R4 adapters; MuleSoft-compatible integration boundary

All infrastructure choices must remain free/open-source unless the project owner explicitly approves a cost.

## Safety and privacy

- Synthetic fixtures only in development and CI.
- No autonomous diagnosis, prescribing, medication changes, or emergency triage decisions.
- Clinical content is informational workflow support and must be reviewed by qualified staff.
- Never commit secrets, patient identifiers, medical records, or production exports.
- Security, clinical governance, privacy, and legal review are required before any real-world deployment.

## License

MIT. See [LICENSE](LICENSE).

### Synthetic patient workflow (local development only)

The patient and appointment modules are intentionally disabled by default and always disabled in production. For a local synthetic-data test, generate a separate encryption key with `openssl rand -base64 32`, set `PATIENT_DATA_ENCRYPTION_KEY`, and set `MEDIMIND_ENABLE_SYNTHETIC_PATIENTS=true` in `.env`. Apply the new migration with `npm run db:deploy`, then run `npm run db:generate`. The migration creates a restricted `medimind_app` database role; the application database user must be permitted to `SET ROLE medimind_app` for row-level security to apply. Use fictional data only.
