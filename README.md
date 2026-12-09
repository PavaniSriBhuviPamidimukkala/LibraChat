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

### Phase 1

- Project directory foundation.
- Minimal FastAPI backend with a health-check root endpoint.

## Technology stack

- **Frontend:** React.js and Tailwind CSS (planned)
- **Backend:** FastAPI
- **Database:** Supabase PostgreSQL (planned)
- **Authentication:** JWT (planned)
- **AI:** Google Gemini API (planned)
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

Start the development server from the `backend/` directory:

```bash
cd backend
uvicorn app.main:app --reload
```

The root endpoint returns the plain-text response `LibraChat Backend Running`.
The FastAPI interactive API documentation is available at
`http://127.0.0.1:8000/docs`.

The frontend directories are placeholders in this phase and do not yet contain
a runnable React application.

## Development phases

1. **Project foundation:** Create the repository structure, backend health
   endpoint, and initial documentation.
2. **Application scaffolding:** Initialize the React/Tailwind frontend and
   establish backend API conventions.
3. **Library data foundation:** Design and connect the Supabase schema for
   users, books, resources, and chat history.
4. **Authentication and roles:** Add JWT-based student and administrator
   access.
5. **Library experience:** Build the student/admin dashboards and chat
   interface, grounded in library data.
6. **AI and retrieval:** Integrate Gemini and add a RAG pipeline so responses
   stay grounded in approved library materials.
