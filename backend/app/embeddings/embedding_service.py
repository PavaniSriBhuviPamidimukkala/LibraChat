from collections.abc import Sequence

import httpx2
from google.genai import errors, types

from app.core.config import GEMINI_EMBEDDING_MODEL
from app.services.gemini_service import get_gemini_client


class EmbeddingServiceError(RuntimeError):
    pass


async def _embed_texts(
    texts: Sequence[str], *, task_type: str
) -> list[list[float]]:
    if not texts:
        return []
    if any(not text.strip() for text in texts):
        raise ValueError("Text to embed must not be empty.")

    client = get_gemini_client()
    try:
        response = await client.aio.models.embed_content(
            model=GEMINI_EMBEDDING_MODEL,
            contents=list(texts),
            config=types.EmbedContentConfig(task_type=task_type),
        )
    except (errors.APIError, httpx2.HTTPError, TimeoutError) as exc:
        raise EmbeddingServiceError("Gemini could not create embeddings.") from exc

    embeddings = response.embeddings or []
    if len(embeddings) != len(texts) or any(
        not embedding.values for embedding in embeddings
    ):
        raise EmbeddingServiceError("Gemini returned incomplete embeddings.")
    return [list(embedding.values) for embedding in embeddings]


async def embed_documents(texts: Sequence[str]) -> list[list[float]]:
    return await _embed_texts(texts, task_type="RETRIEVAL_DOCUMENT")


async def embed_query(text: str) -> list[float]:
    embeddings = await _embed_texts([text], task_type="RETRIEVAL_QUERY")
    return embeddings[0]
