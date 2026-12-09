# LibraChat Architecture

## Purpose and scope

LibraChat is a virtual librarian for college libraries, not a general-purpose
chatbot. Its planned answers are limited to library-related material such as
books, syllabi, reference materials, library guidelines, and academic
resources.

This document describes the intended architecture. The current backend
includes a FastAPI health endpoint, SQLAlchemy models and Pydantic schemas,
bcrypt/JWT authentication, role authorization, and a Gemini-powered chatbot.
Book and resource APIs are also available. Local development uses SQLite;
PostgreSQL connections are configured through environment variables and
managed with Alembic migrations.

## Planned components

- **Frontend:** React.js and Tailwind CSS for student and administrator
  experiences, including dashboards and the library chat interface.
- **Backend:** FastAPI application under `backend/app/`, organized into routes,
  models, schemas, services, database, and authentication packages.
- **Library APIs:** Authenticated book and resource routes delegate catalog
  operations to dedicated services and return validated schemas.
- **Database layer:** SQLAlchemy models represent users, books, resources, and
  chat history. Chat history belongs to a user; catalog records are independent.
  SQLite tables are initialized for local development; PostgreSQL schema
  changes are applied with Alembic.
- **Database configuration:** `DATABASE_URL` takes precedence over
  `SUPABASE_DATABASE_URL`. Credentials are supplied by the deployment
  environment and are not committed.
- **Authentication:** bcrypt password hashes, expiring JWT access tokens, and
  database-backed role checks. Public registration creates student accounts;
  administrator accounts must be provisioned outside public registration.
- **AI:** Google Gemini API with library-scoped system instructions. A future
  retrieval-augmented generation (RAG) layer will ground responses in approved
  library content.

## Chat request flow

1. An authenticated user submits a question to `POST /chatbot/query`.
2. The backend validates the JWT and associates the request with its user.
3. The route calls the retrieval hook. It currently returns no chunks because
   no vector store is configured.
4. The Gemini service applies library-only instructions and generates a
   response, optionally using retrieved context when available.
5. The backend stores the question and answer in chat history, then returns
   the answer.

The current retrieval hook is a placeholder and does not retrieve
college-specific catalog, syllabus, or guideline content. PDF extraction,
document ingestion, and vector indexing are not implemented. Live Supabase
connectivity must be verified in the deployment environment.

## Library API access

- Students and admins can list/search books and view resources.
- Admins can create, update, and delete books, and create or update resources.
- Role checks use the existing JWT-backed user lookup.

The `rag/`, `embeddings/`, `document_processing/`, and `vector_store/`
packages separate future ingestion, chunking, embedding, retrieval, and
storage responsibilities. The Gemini embedding service and vector-store
protocol are prepared, but no vector store is configured or queried.

## Current backend endpoint

- `GET /` returns the JSON response `{"message": "LibraChat Backend Running"}`.
- `POST /chatbot/query` requires a valid bearer JWT.
- Book and resource routes are grouped under `/books` and `/resources`.
