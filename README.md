# LibraChat

LibraChat is an AI-powered virtual librarian designed for college libraries. It
will help students find library books, syllabus information, reference
materials, library guidelines, and other academic resources. It is not
intended to be a general-purpose chatbot.

## Features

### Planned

- Discover library books and academic resources through a chat interface.
- Provide information about syllabi, reference materials, and library
  guidelines.
- Provide separate student and administrator experiences.
- Restrict assistant answers to library-related information.
- Register student accounts and authenticate with expiring JWT access tokens.
- Answer library-scoped chatbot questions through the Gemini API.

### Phase 1

- Project directory foundation.
- Minimal FastAPI backend with a health-check root endpoint.

## Technology stack

- **Frontend:** React.js and Tailwind CSS (planned)
- **Backend:** FastAPI
- **Database:** SQLAlchemy with local SQLite development support and
  environment-configured Supabase PostgreSQL; Alembic migrations.
- **Authentication:** bcrypt password hashing and JWT authentication are
  implemented in the backend.
- **AI:** Google Gemini API (integrated without RAG)
- **Future architecture:** Retrieval-augmented generation (RAG)

## Project structure

```text
frontend/       Frontend source and feature directories
backend/        FastAPI application
database/       Placeholders for future data domains
docs/           Architecture and development plan
```

## Run the backend

From the repository root, create and activate a project-local Python
environment, then install the backend dependencies:

```bash
python -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
```

On Windows PowerShell, activate the environment with:

```powershell
backend\.venv\Scripts\Activate.ps1
```

Configure a private JWT secret (at least 32 bytes) in `backend/.env` before
using authentication. The local database defaults to SQLite; Supabase is not
connected. Start the server from the `backend/` directory:

```bash
cd backend
uvicorn app.main:app --reload
```

The root endpoint returns the JSON response
`{"message": "LibraChat Backend Running"}`.
The FastAPI interactive API documentation is available at
`http://127.0.0.1:8000/docs`.

The frontend directories are placeholders in this phase and do not yet contain
a runnable React application.

## Development phases

1. **Project foundation:** Create the repository structure, backend health
   endpoint, and initial documentation.
2. **Database design preparation:** Define SQLAlchemy models and Pydantic
   schemas for users, books, resources, and chat history.
3. **Authentication and authorization:** Add bcrypt/JWT authentication and
   student/admin role checks.
4. **Gemini integration:** Add authenticated, library-scoped Gemini responses
   and chat history persistence.
5. **Library knowledge APIs:** Add role-protected book/resource APIs and RAG
   preparation placeholders.
6. **Database integration:** Configure Supabase PostgreSQL and apply Alembic
   migrations.
7. **RAG architecture foundation:** Prepare document processing, chunking,
   Gemini embeddings, retrieval, and a vector-store interface.
8. **Retrieval-augmented generation:** Ground responses in approved library
   materials.
9. **Application and library experience:** Initialize React/Tailwind and build
   student/admin dashboards and the library chat interface.
