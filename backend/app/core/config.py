import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

SUPABASE_DATABASE_URL = os.getenv("SUPABASE_DATABASE_URL", "")
DATABASE_URL = os.getenv("DATABASE_URL", "") or SUPABASE_DATABASE_URL
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
GEMINI_EMBEDDING_MODEL = os.getenv(
    "GEMINI_EMBEDDING_MODEL", "gemini-embedding-001"
)
GEMINI_EMBEDDING_DIMENSIONS = 768
RAG_TOP_K = int(os.getenv("RAG_TOP_K", "5"))
RAG_RELEVANCE_THRESHOLD = float(os.getenv("RAG_RELEVANCE_THRESHOLD", "0.5"))
JWT_SECRET = os.getenv("JWT_SECRET", "")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

if not 1 <= RAG_TOP_K <= 50:
    raise ValueError("RAG_TOP_K must be between 1 and 50.")
if not 0.0 <= RAG_RELEVANCE_THRESHOLD <= 1.0:
    raise ValueError("RAG_RELEVANCE_THRESHOLD must be between 0 and 1.")
