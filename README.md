# MediMind AI

An open-source, privacy-first hospital operations platform foundation for patients, clinicians, and hospital teams.

> **Development status:** Early foundation. This repository is not a medical device, EHR replacement, or clinically validated system. Use synthetic data only. Do not enter real patient information.

## Available foundation

- Responsive hospital operations dashboard.
- Better Auth email/password authentication and server-managed sessions.
- PostgreSQL + Prisma tenant model for hospitals, memberships, and audit events.
- Deny-by-default hospital roles and active-membership checks.
- Patient profile registration with tenant-scoped medical record numbers.
- Patient self-service profile creation for linked patient accounts.
- Appointment requests, staff scheduling, doctor selection, and audited status transitions.
- FHIR R4 integration boundary.
- Append-only audit event migration.
- Free local PostgreSQL development with Docker Compose.

## Local development

Requirements: Node.js 20+, npm, and Docker Compose.

1. Copy `.env.example` to `.env`.
2. Replace `BETTER_AUTH_SECRET` with a fresh value from `openssl rand -base64 32`.
3. Start the local database: `docker compose up -d`.
4. Install dependencies: `npm install`.
5. Validate and generate the database client: `npm run db:validate && npm run db:generate`.
6. Apply migrations: `npm run db:deploy`.
7. Start the app: `npm run dev`.
8. Open `http://localhost:3000/sign-in` and register the intended administrator.
9. Configure the three `BOOTSTRAP_*` values in `.env`, then run `npm run db:seed` to create the demo hospital and grant admin membership to that already-registered account.
10. Register synthetic patient and staff accounts. The hospital administrator must provision active memberships before users can access hospital workflows.

## Patient and appointment API

- `GET/POST /api/patients` — tenant-scoped patient directory and registration.
- `GET/POST /api/appointments` — appointment list, requests, and scheduling.
- `PATCH /api/appointments/:appointmentId` — approved status transitions.
- `GET /api/providers` — active doctors within the current hospital.

Every endpoint validates the signed-in session and active hospital membership. Patient accounts are restricted to their own linked profile and appointments. Staff access is role-gated server-side. Writes and audit events are committed together.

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
- Do not commit patient identifiers, clinical records, credentials, or production exports.
- No autonomous diagnosis, prescribing, medication changes, treatment recommendations, or emergency triage.
- Clinical and operational workflows require qualified human oversight.
- This early scheduling feature does not calculate real provider availability, clinic hours, slot duration, or emergency priority.
- Security, clinical governance, privacy, and legal review are required before real-world deployment.

## License

MIT. See [LICENSE](LICENSE).
