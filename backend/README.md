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
├── alembic/            Versioned database migrations
├── authentication/     Password, JWT, and authorization helpers
├── document_processing/ PDF extraction and text preparation
├── rag/                Chunking and retrieval pipeline foundation
├── embeddings/         Gemini embedding service
└── vector_store/       Future vector-store protocol
```

The API provides `GET /`, which returns:

```json
{"message": "LibraChat Backend Running"}
```

Configure `DATABASE_URL` or `SUPABASE_DATABASE_URL` for the database.
`DATABASE_URL` takes precedence. SQLite remains supported for local
development. Gemini is configured through `GEMINI_API_KEY`.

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

Copy the example configuration. Set either database URL and a private JWT
secret (at least 32 bytes). Keep `.env` out of source control:

```bash
cp backend/.env.example backend/.env
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

For local SQLite, set `DATABASE_URL=sqlite:///./librachat.db`. To use Supabase,
set `SUPABASE_DATABASE_URL` to the connection string from the Supabase project
and leave `DATABASE_URL` empty (or set `DATABASE_URL` directly). Put the
generated value in `JWT_SECRET`, then run from the repository root:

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
  college-specific content yet. The retrieval hook currently returns no
  context because no vector store is configured.

## RAG foundation

- `document_processing/` prepares cleaned text; PDF extraction is a
  placeholder.
- `rag/chunking.py` splits prepared text into overlapping character chunks.
- `embeddings/` provides Gemini embedding calls, but the chat flow does not
  invoke them until a vector store is configured.
- `vector_store/` defines an async interface only; no pgvector or external
  vector database is installed or connected.

## Library APIs

- `GET /books` and `GET /books/search` are available to students and admins.
- `POST /books`, `PUT /books/{id}`, and `DELETE /books/{id}` are admin-only.
- `GET /resources` is available to students and admins.
- `POST /resources` and `PUT /resources/{id}` are admin-only.

Book and resource data is stored in the local SQLAlchemy-backed database for
development. Search supports title, author, department, and semester filters.

## Database migrations

From `backend/`, with the database URL set in the environment or `.env`:

```bash
alembic revision --autogenerate -m "Describe schema change"
alembic upgrade head
```

For a fresh database, apply the checked-in initial migration with
`alembic upgrade head`. Review each generated migration before applying it.
The initial migration creates the users, books, resources, and chat-history
tables. Application startup only initializes tables automatically for SQLite;
PostgreSQL schemas are managed by Alembic. Supabase connectivity must be tested
with project credentials in the deployment environment.
