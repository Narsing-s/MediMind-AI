# MediMind AI

An open-source, privacy-first hospital operations platform foundation for patients, clinicians, and hospital teams.

> **Development status:** Early foundation. This repository is not a medical device, EHR replacement, or clinically validated system. Use synthetic data only. Do not enter real patient information.

## Product goals

- Patient-facing services: registration, appointments, visit information, and follow-up coordination.
- Hospital operations: staff workspaces, department queues, beds, laboratory and pharmacy workflows, billing, and discharge coordination.
- AI assistance: bounded agents that summarize, route requests, and prepare drafts for authorized human review.
- Interoperability: standards-oriented HL7 FHIR integration boundaries.
- Safety: least-privilege access, explicit consent, auditability, and human approval for consequential actions.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SECURITY.md](docs/SECURITY.md), and [docs/ROADMAP.md](docs/ROADMAP.md).

## Planned stack

- Next.js + TypeScript web application
- React Native / Expo mobile client (separate app workspace, later phase)
- Node.js API boundary
- PostgreSQL persistence
- FHIR R4 integration adapter
- Provider-agnostic AI orchestration with deterministic tool permissions

All infrastructure choices must remain free/open-source unless the project owner explicitly approves a cost.

## Local development

The application workspace will be added in the foundation phase. Do not configure production credentials or real patient data in local development.

## Safety and privacy

- Synthetic fixtures only in development and CI.
- No autonomous diagnosis, prescribing, medication changes, or emergency triage decisions.
- Clinical content is informational workflow support and must be reviewed by qualified staff.
- Never commit secrets, patient identifiers, medical records, or production exports.
- Security and compliance review is required before any real-world deployment.

## License

MIT. See [LICENSE](LICENSE).
