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
├── models/             Future data models
├── schemas/            Future request and response schemas
├── services/           Future application/business logic
├── database/           Future database integration
└── authentication/     Future authentication implementation
```

The current implementation only provides `GET /`, which returns:

```json
{"message": "LibraChat Backend Running"}
```

Database connectivity, authentication, and AI integrations are not
implemented.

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

## Run the server

From the repository root:

```bash
cd backend
uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`; interactive documentation
is at `http://127.0.0.1:8000/docs`.

## Environment variables

Copy `.env.example` to `.env` to prepare local configuration. The example
contains empty placeholders only. `app/core/config.py` loads the backend
`.env` file when present and reads these values from the environment.
