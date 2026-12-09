# LibraChat Backend

## Purpose

The backend provides the API foundation for LibraChat, a virtual librarian
focused on college-library content such as books, syllabi, reference
materials, library guidelines, and academic resources.

## Architecture

```text
app/
├── main.py             FastAPI application and root health endpoint
├── core/               Application configuration
├── routes/             API route modules for auth, chatbot, and books
├── models/             SQLAlchemy library and user models
├── schemas/            Request and response validation
├── services/           Authentication, catalog, and Gemini logic
├── database/           SQLAlchemy engine and session dependencies
├── authentication/     Password, JWT, and authorization helpers
├── rag/                Future retrieval pipeline (documentation only)
├── embeddings/         Future embedding generation (documentation only)
└── vector_store/       Future vector index (documentation only)
```

The API provides `GET /`, which returns:

```json
{"message": "LibraChat Backend Running"}
```

Authentication and chat history use the local SQLite database by default.
Gemini is configured through `GEMINI_API_KEY`; Supabase is not configured or
contacted.

## Install dependencies

From the repository root, create and activate a project-local virtual
environment:

```bash
python -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
```

On Windows PowerShell, activate it with:

```powershell
backend\.venv\Scripts\Activate.ps1
```

## Configure and run

Copy the example configuration and set a private JWT secret (at least 32
bytes). Keep `.env` out of source control:

```bash
cp backend/.env.example backend/.env
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Set the generated value as `JWT_SECRET` in `backend/.env`, then run from the
repository root:

```bash
cd backend
uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`; interactive documentation
is at `http://127.0.0.1:8000/docs`.

## Authentication

- `POST /auth/register` creates a student account.
- `POST /auth/login` verifies credentials and returns a short-lived JWT.
- Protected routes can use role dependencies from
  `app/authentication/dependencies.py`.

## Chatbot

- `POST /chatbot/query` requires a valid bearer JWT.
- The Gemini service applies LibraChat's library-only system instructions and
  saves successful answers to the authenticated user's chat history.
- Set `GEMINI_API_KEY` in `backend/.env`; missing configuration returns a
  service-unavailable response.
- Questions are checked for empty input, but responses are not grounded in
  college-specific content until a future RAG phase.

## Library APIs

- `GET /books` and `GET /books/search` are available to students and admins.
- `POST /books`, `PUT /books/{id}`, and `DELETE /books/{id}` are admin-only.
- `GET /resources` is available to students and admins.
- `POST /resources` and `PUT /resources/{id}` are admin-only.

Book and resource data is stored in the local SQLAlchemy-backed database for
development. Search supports title, author, department, and semester filters.

The local SQLite schema is initialized for development. Configuring a
PostgreSQL URL does not create tables or establish a connection at startup;
database migrations and Supabase integration remain future work.
