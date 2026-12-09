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

### Phase 4 — Google Gemini API integration

- [x] Load `GEMINI_API_KEY` from environment configuration without storing
  credentials in source.
- [x] Keep Gemini client and library-only instructions in a separate service.
- [x] Add an authenticated chatbot endpoint and persist successful responses
  to the user's chat history.
- [x] Return explicit errors for missing Gemini configuration and provider
  failures; validate empty questions.

#### AI architecture

The chatbot route calls the asynchronous Gemini service. The service uses the
Google Gen AI SDK and applies system instructions that limit responses to
college-library and academic-resource topics. RAG and college-specific
retrieval are not part of this phase.

#### Request flow

1. Validate the question and authenticate the caller using the existing JWT.
2. Send the question to the Gemini service with LibraChat's library-only
   instruction.
3. Return a generated answer and persist the user, question, and answer to
   chat history.

#### Security approach

- Load the Gemini key from the backend `.env`/environment; never commit or log
  its value.
- Require a valid JWT before calling Gemini and associate stored history with
  the authenticated user.
- Keep provider error details and credentials out of API responses.

### Phase 5 — Library knowledge APIs and RAG preparation

- [x] Add student/admin book listing, search, create, update, and delete APIs.
- [x] Add resource listing, create, and update APIs with role-based access.
- [x] Keep catalog business logic in dedicated service modules.
- [x] Add documentation placeholders for RAG, embeddings, and vector storage.

#### API architecture

Requests pass through authenticated FastAPI routes and role dependencies to
book/resource services, which query the existing SQLAlchemy models. Response
schemas validate the returned catalog data. Books can be searched by title,
author, department, and semester.

#### Authorization

- Students and admins can view/search books and view resources.
- Only admins can create, update, and delete books or create and update
  resources.

#### RAG preparation

The `rag/`, `embeddings/`, and `vector_store/` packages document future
responsibilities only. This phase adds no embeddings, vector database,
document ingestion, or RAG retrieval. Gemini remains unchanged.

### Phase 6 — Supabase PostgreSQL integration and migrations

- [x] Resolve `DATABASE_URL` first and `SUPABASE_DATABASE_URL` as a fallback
  from environment configuration.
- [x] Configure SQLAlchemy to use PostgreSQL with the psycopg2 driver while
  retaining explicit SQLite URLs for local development.
- [x] Initialize Alembic with model metadata and an initial migration for
  users, books, resources, and chat history.
- [x] Keep PostgreSQL table creation under Alembic rather than application
  startup.

#### Supabase architecture

FastAPI services use the SQLAlchemy engine configured from environment
variables. PostgreSQL URLs are handled with psycopg2; SQLite remains available
for local development. Supabase credentials are not stored in code or in the
example environment file.

#### Migration strategy

Alembic's `env.py` imports the shared SQLAlchemy metadata, and revisions live
under `backend/alembic/versions/`. Review each generated revision, apply it
with `alembic upgrade head`, and use Alembic downgrade commands only when a
reviewed rollback is appropriate.

#### Database flow

An API request obtains a SQLAlchemy session through the existing database
dependency, and the service queries or updates ORM models. Alembic applies
schema revisions to PostgreSQL before deployment. SQLite table initialization
remains limited to local development.

The migration and service layer are verified against local SQLite. Live
Supabase connectivity remains to be verified using deployment credentials.

### Phase 7 — RAG architecture foundation

- [x] Add document extraction, cleaning, and preparation interfaces.
- [x] Add configurable character-based text chunking with overlap.
- [x] Prepare Gemini document/query embedding functions without making API
  calls during development.
- [x] Define a vector-store protocol without selecting or installing a vector
  database.
- [x] Add a retrieval hook to the Gemini chat flow.

#### RAG architecture

The planned ingestion path is document extraction → text cleaning and
preparation → chunking → Gemini embeddings → vector-store upsert. At query
time, the system will embed the question, search the vector store, and pass
relevant chunks to Gemini as library context.

#### Phase 7 baseline

Phase 7 established the retrieval interfaces and optional context support.
Phase 9 connects these interfaces to persistent vector storage and makes
retrieved context part of the chat request flow.

#### Boundaries and limitations

- Phase 8 adds text-based PDF extraction and ingestion; scanned PDFs are not
  OCR-processed.
- Chunking uses character limits rather than tokenizer-based limits.
- Embedding persistence and retrieval are implemented in Phase 9.
- Responses can use ingested library content; unindexed resources and
  documents without extracted text are not retrievable.

### Phase 8 — Document intelligence and knowledge ingestion

- [x] Add an admin-only PDF upload endpoint with required resource metadata.
- [x] Extract, clean, and prepare PDF text, then split it into reusable chunks.
- [x] Generate Gemini document embeddings in preparation for vector indexing.
- [x] Persist resource metadata, extracted text, and chunks using SQLAlchemy.
- [x] Add an Alembic migration for resource metadata and `resource_chunks`.

#### Upload and processing flow

1. An administrator submits a PDF and its title, department, semester, and
   resource type to `POST /resources/upload`.
2. The API checks the declared content type and enforces a 10 MB limit while
   reading the upload. The processing service verifies the PDF signature,
   rejects encrypted/oversized documents, and extracts text with PyMuPDF.
3. Extracted text is cleaned, prepared, and split into overlapping chunks.
   PDFs without extractable text are rejected; OCR is not performed.
4. Gemini generates document embeddings; Phase 9 stores them with their chunk
   text and resource metadata in the vector store.
5. The resource and its chunks are committed together. The original PDF file
   is not retained; extracted text and its metadata are stored in the database.

#### Authorization and limits

- Uploads and resource management require an authenticated admin JWT.
- Students and admins retain read access to resources.
- The upload route bounds request reads and reports invalid PDFs, missing
  Gemini configuration, provider failures, and database failures explicitly.
- Vector storage and retrieval are implemented in Phase 9.

### Phase 9 — Retrieval-augmented generation

- [x] Add pgvector support for Supabase PostgreSQL with a JSON-backed SQLite
  development implementation.
- [x] Persist chunk embeddings, chunk indices, and resource metadata on
  `resource_chunks`; use a cosine-distance HNSW index in PostgreSQL.
- [x] Embed chat queries, retrieve the top five similar chunks, and pass their
  text and source metadata to Gemini before saving chat history.
- [x] Keep upload admin-only, chatbot access authenticated, and embeddings out
  of API responses.

#### Vector architecture and flow

The existing `resource_chunks` table is the vector record: it links each
`chunk_id` to its `resource_id`, text, 768-dimensional embedding, chunk index,
and JSON metadata. PostgreSQL uses the pgvector `vector(768)` type and an HNSW
cosine index. Local SQLite stores vectors as JSON and uses an in-process cosine
similarity fallback.

Ingestion now embeds chunks and writes the resource, chunks, metadata, and
vectors in one SQLAlchemy transaction. At chat time, LibraChat embeds the
question, searches for the five nearest vectors, passes relevant text and
resource metadata to Gemini, and stores the answer in chat history. If the
Gemini embedding service is unavailable, the chatbot reports an explicit
upstream error rather than silently skipping retrieval.

The Phase 9 migration enables pgvector and adds the vector, metadata, chunk
index, and HNSW index schema. Apply it with `alembic upgrade head` after
configuring `DATABASE_URL` or `SUPABASE_DATABASE_URL`. The migration does not
connect to Supabase during local tests.

#### Phase 9 baseline limitations

- Existing Phase 8 chunks have no vectors; they must be re-ingested or
  re-embedded before they can be retrieved.
- Scanned PDFs remain unsupported because OCR is intentionally out of scope.
- Configurable relevance thresholds and source citations are added in
  Phase 10.

### Phase 10 — RAG quality and AI assistant experience

- [x] Add a configurable top-k and cosine-similarity relevance threshold.
- [x] Filter retrieval by optional department, semester, and resource type.
- [x] Return source titles, types, and cited chunks with chatbot responses;
  persist the cited answer in chat history.
- [x] Instruct Gemini to use retrieved context only, acknowledge missing
  information, avoid unsupported claims, and cite supplied titles.
- [x] Add evaluation tests for relevant/irrelevant results, empty context,
  citations, metadata filters, and chat-history persistence.
- [x] Review configuration, errors, safe logging, API schemas, and auth.

The chat request can include optional metadata filters. Retrieval embeds the
question, searches only matching resource chunks, and keeps results scoring at
least `RAG_RELEVANCE_THRESHOLD` (default `0.5`), up to `RAG_TOP_K` (default
`5`). The assistant returns source metadata and exact source-title citations;
when context is empty or insufficient, its instructions require it to say so.
These settings are validated at startup and can be set in the backend
environment. Logs classify provider and database errors without logging
questions, embeddings, or credentials. FastAPI continues to generate its
interactive API documentation from request/response schemas.

#### Evaluation boundaries

- Relevance scoring is cosine similarity; the threshold needs calibration
  against the college's real library corpus.
- Metadata filters are exact matches and can narrow retrieval further; they
  do not replace authorization.
- Existing chunks without embeddings remain excluded until re-embedded.
- Automated tests mock Gemini and vector search; production Supabase and live
  Gemini behavior remain to be verified in deployment.

### Phase 11 — Application scaffolding and library experience

- Initialize React.js and Tailwind CSS in `frontend/`.
- Establish frontend/backend development conventions and API boundaries.
- Add basic automated checks for the application scaffolds.
- Build the landing page, student and administrator login flows, dashboards,
  and library chat interface.
- Add library search and resource-management workflows.
