# LibraChat Project Plan

## Development principles

- Build incrementally, phase by phase.
- Keep the assistant focused on college-library and academic-resource
  information; do not make it a general-purpose chatbot.
- Keep dependencies inside project-managed environments.
- Keep secrets out of source control and document configuration as features
  are introduced.

## Phases

### Phase 1 — Project foundation

- [x] Create frontend, backend, database, and documentation directories.
- [x] Add a minimal FastAPI application and root health endpoint.
- [x] Document the initial architecture, run instructions, and plan.

### Phase 2 — Database design preparation

- [x] Add SQLAlchemy ORM models for users, books, resources, and chat history.
- [x] Add Pydantic schemas for validating those records.
- [x] Prepare an environment-driven PostgreSQL engine factory without
  connecting to Supabase or creating tables.
- [x] Relate chat history to its user; keep books and resources as independent
  library catalog records.

### Phase 3 — Authentication and authorization

- [x] Hash and verify passwords with bcrypt.
- [x] Add expiring JWT access tokens and authenticated-user dependencies.
- [x] Restrict public registration to student accounts.
- [x] Add reusable student/admin authorization dependencies.
- [x] Provide register and login endpoints using the existing SQLAlchemy user
  model.

### Phase 4 — Database integration

- Configure the Supabase PostgreSQL connection using a local environment
  variable.
- Add migrations and database connectivity checks.
- Verify model metadata against the intended PostgreSQL schema.

### Phase 5 — Application scaffolding and library experience

- Initialize React.js and Tailwind CSS in `frontend/`.
- Establish frontend/backend development conventions and API boundaries.
- Add basic automated checks for the application scaffolds.
- Build the landing page, student and administrator login flows, dashboards,
  and library chat interface.
- Add library search and resource-management workflows.

### Phase 6 — AI and retrieval

- Integrate the Google Gemini API.
- Add a RAG pipeline over approved library materials.
- Validate that answers remain grounded in library-related information and
  handle unsupported questions appropriately.
