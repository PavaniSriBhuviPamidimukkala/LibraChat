# LibraChat Architecture

## Purpose and scope

LibraChat is a virtual librarian for college libraries, not a general-purpose
chatbot. Its planned answers are limited to library-related material such as
books, syllabi, reference materials, library guidelines, and academic
resources.

This document describes the intended architecture. The current backend
foundation includes a FastAPI health endpoint, SQLAlchemy model definitions,
Pydantic validation schemas, and environment-driven database configuration.
The database engine is not created unless explicitly requested, and no
Supabase connection is established.

## Planned components

- **Frontend:** React.js and Tailwind CSS for student and administrator
  experiences, including dashboards and the library chat interface.
- **Backend:** FastAPI application under `backend/app/`, organized into routes,
  models, schemas, services, database, and authentication packages.
- **Database layer:** SQLAlchemy models represent users, books, resources, and
  chat history. Chat history belongs to a user; catalog records are independent.
- **Database:** Supabase PostgreSQL for users, books, resources, and chat
  history.
- **Authentication:** JWT-based authentication for student and administrator
  roles.
- **AI:** Google Gemini API, with a future retrieval-augmented generation
  (RAG) layer to ground responses in approved library content.

## Request flow (planned)

1. A student or administrator uses the React frontend.
2. The frontend calls the FastAPI backend.
3. The backend applies role-based access and retrieves authorized library
   information from Supabase.
4. The AI/retrieval layer uses approved library material to formulate a
   library-scoped response.
5. The backend returns the response to the frontend.

The steps above are a target design; authentication, database connectivity,
persistence, and AI integration are not implemented yet.

## Current backend endpoint

- `GET /` returns the JSON response `{"message": "LibraChat Backend Running"}`.
