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
├── services/           Authentication workflows
├── database/           SQLAlchemy engine and session dependencies
└── authentication/     Password, JWT, and authorization helpers
```

The API provides `GET /`, which returns:

```json
{"message": "LibraChat Backend Running"}
```

Authentication endpoints use the local SQLite database by default. Supabase
is not configured or contacted. AI integrations are not implemented.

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

The local SQLite schema is initialized for development. Configuring a
PostgreSQL URL does not create tables or establish a connection at startup;
database migrations and Supabase integration remain future work.
