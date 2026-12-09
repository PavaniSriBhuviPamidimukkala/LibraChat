from sqlalchemy.orm import Session

from app.embeddings.embedding_service import embed_query
from app.vector_store.sqlalchemy_store import SQLAlchemyVectorStore
from app.vector_store.store import VectorSearchResult, VectorStore


async def retrieve_context(
    question: str,
    *,
    db: Session,
    vector_store: VectorStore | None = None,
    limit: int = 5,
) -> list[VectorSearchResult]:
    if not question.strip():
        raise ValueError("Question must not be empty.")
    if limit <= 0:
        raise ValueError("limit must be greater than zero.")

    query_embedding = await embed_query(question)
    if vector_store is None:
        vector_store = SQLAlchemyVectorStore(db)
    return await vector_store.search(query_embedding, limit=limit)
