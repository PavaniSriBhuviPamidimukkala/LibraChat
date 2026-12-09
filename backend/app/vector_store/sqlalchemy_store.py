import math
from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import GEMINI_EMBEDDING_DIMENSIONS
from app.models.resource import ResourceChunk
from app.vector_store.store import VectorRecord, VectorSearchResult, VectorStore


def _validated_embedding(embedding: Sequence[float]) -> list[float]:
    values = [float(value) for value in embedding]
    if len(values) != GEMINI_EMBEDDING_DIMENSIONS or not all(
        math.isfinite(value) for value in values
    ):
        raise ValueError(
            f"Embeddings must contain {GEMINI_EMBEDDING_DIMENSIONS} finite values."
        )
    return values


def _search_result(chunk: ResourceChunk, score: float) -> VectorSearchResult:
    return VectorSearchResult(
        chunk_id=str(chunk.id),
        document_id=str(chunk.resource_id),
        chunk_index=chunk.chunk_index,
        text=chunk.chunk_text,
        score=score,
        metadata=chunk.chunk_metadata or {},
    )


def _cosine_distance(left: Sequence[float], right: Sequence[float]) -> float:
    dot_product = math.fsum(a * b for a, b in zip(left, right, strict=True))
    left_norm = math.sqrt(math.fsum(value * value for value in left))
    right_norm = math.sqrt(math.fsum(value * value for value in right))
    if not left_norm or not right_norm:
        return 1.0
    return 1.0 - dot_product / (left_norm * right_norm)


class SQLAlchemyVectorStore(VectorStore):
    def __init__(self, db: Session) -> None:
        self.db = db

    async def upsert(self, records: Sequence[VectorRecord]) -> None:
        for record in records:
            chunk_id = UUID(record.chunk_id)
            resource_id = UUID(record.document_id)
            embedding = _validated_embedding(record.embedding)
            chunk = self.db.get(ResourceChunk, chunk_id)
            if chunk is None:
                chunk = ResourceChunk(
                    id=chunk_id,
                    resource_id=resource_id,
                    chunk_index=record.chunk_index,
                    chunk_text=record.text,
                )
                self.db.add(chunk)
            elif chunk.resource_id != resource_id:
                raise ValueError("A vector record cannot change its resource.")

            chunk.chunk_index = record.chunk_index
            chunk.chunk_text = record.text
            chunk.embedding = embedding
            chunk.chunk_metadata = dict(record.metadata)

    async def search(
        self, embedding: Sequence[float], *, limit: int
    ) -> list[VectorSearchResult]:
        if limit <= 0:
            raise ValueError("limit must be greater than zero.")
        query_embedding = _validated_embedding(embedding)

        if self.db.bind is not None and self.db.bind.dialect.name == "postgresql":
            distance = ResourceChunk.embedding.cosine_distance(query_embedding)
            statement = (
                select(
                    ResourceChunk.id,
                    ResourceChunk.resource_id,
                    ResourceChunk.chunk_index,
                    ResourceChunk.chunk_text,
                    ResourceChunk.chunk_metadata,
                    distance.label("distance"),
                )
                .where(ResourceChunk.embedding.is_not(None))
                .order_by(distance, ResourceChunk.id)
                .limit(limit)
            )
            return [
                VectorSearchResult(
                    chunk_id=str(chunk_id),
                    document_id=str(resource_id),
                    chunk_index=chunk_index,
                    text=text,
                    score=1.0 - float(distance),
                    metadata=metadata or {},
                )
                for (
                    chunk_id,
                    resource_id,
                    chunk_index,
                    text,
                    metadata,
                    distance,
                ) in self.db.execute(statement)
            ]

        chunks = self.db.scalars(
            select(ResourceChunk).where(ResourceChunk.embedding.is_not(None))
        )
        scored_chunks = [
            (_cosine_distance(query_embedding, chunk.embedding), chunk)
            for chunk in chunks
            if chunk.embedding is not None
            and len(chunk.embedding) == GEMINI_EMBEDDING_DIMENSIONS
        ]
        scored_chunks.sort(key=lambda result: (result[0], str(result[1].id)))
        return [
            _search_result(chunk, 1.0 - distance)
            for distance, chunk in scored_chunks[:limit]
        ]
