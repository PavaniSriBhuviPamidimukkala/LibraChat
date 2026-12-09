import asyncio
import unittest
from unittest.mock import AsyncMock, Mock, patch
from types import SimpleNamespace
from uuid import UUID, uuid4

import pymupdf
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.authentication.dependencies import get_current_user
from app.core.config import GEMINI_EMBEDDING_DIMENSIONS
from app.database.database import Base, get_db
from app.embeddings.embedding_service import embed_documents
from app.main import app
from app.models.chat_history import ChatHistory
from app.models.resource import Resource, ResourceChunk
from app.models.user import User
from app.rag.retrieval import retrieve_context
from app.vector_store.sqlalchemy_store import SQLAlchemyVectorStore
from app.vector_store.store import VectorSearchResult, VectorStore


class ResourceUploadTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        with Session(self.engine, expire_on_commit=False) as db:
            self.admin = User(
                id=uuid4(),
                name="Admin",
                email="admin@example.test",
                password_hash="test",
                role="admin",
            )
            self.student = User(
                id=uuid4(),
                name="Student",
                email="student@example.test",
                password_hash="test",
                role="student",
            )
            db.add_all((self.admin, self.student))
            db.commit()

        def override_db():
            with Session(self.engine, expire_on_commit=False) as db:
                yield db

        app.dependency_overrides[get_db] = override_db
        self.client = TestClient(app)
        self.pdf_data = self._create_pdf()

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()
        self.engine.dispose()

    @staticmethod
    def _create_pdf() -> bytes:
        document = pymupdf.open()
        document.new_page().insert_text(
            (72, 72),
            "Python programming books for the library and academic resources.",
        )
        return document.tobytes()

    def _upload(self, content: bytes):
        return self.client.post(
            "/resources/upload",
            data={
                "title": "Python Guide",
                "department": "CS",
                "semester": "1",
                "type": "book",
            },
            files={"file": ("guide.pdf", content, "application/pdf")},
        )

    def test_upload_requires_admin(self) -> None:
        self.assertEqual(self.client.post("/resources/upload").status_code, 401)

        app.dependency_overrides[get_current_user] = lambda: self.student
        response = self._upload(self.pdf_data)
        self.assertEqual(response.status_code, 403)

    def test_admin_upload_persists_chunks_and_embeddings(self) -> None:
        app.dependency_overrides[get_current_user] = lambda: self.admin
        with patch(
            "app.services.document_ingestion_service.embed_documents",
            new=AsyncMock(
                return_value=[[0.1] * GEMINI_EMBEDDING_DIMENSIONS]
            ),
        ) as embed_documents:
            response = self._upload(self.pdf_data)

        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.assertNotIn("embedding", result)
        self.assertEqual(result["uploaded_by"], str(self.admin.id))
        self.assertIn("Python programming books", result["content"])
        embed_documents.assert_awaited_once()

        with Session(self.engine) as db:
            resource = db.get(Resource, UUID(result["id"]))
            self.assertIsNotNone(resource)
            self.assertEqual(resource.uploaded_by, self.admin.id)
            self.assertEqual(
                db.scalar(select(func.count()).select_from(ResourceChunk)), 1
            )
            chunk = db.scalar(select(ResourceChunk))
            self.assertEqual(len(chunk.embedding), GEMINI_EMBEDDING_DIMENSIONS)
            self.assertEqual(chunk.chunk_index, 0)
            self.assertEqual(chunk.chunk_metadata["title"], "Python Guide")

            result_chunks = asyncio.run(
                SQLAlchemyVectorStore(db).search(
                    [0.1] * GEMINI_EMBEDDING_DIMENSIONS,
                    limit=1,
                )
            )
            self.assertEqual(len(result_chunks), 1)
            self.assertAlmostEqual(result_chunks[0].score, 1.0)

    def test_invalid_pdf_is_rejected(self) -> None:
        app.dependency_overrides[get_current_user] = lambda: self.admin
        response = self._upload(b"not a PDF")
        self.assertEqual(response.status_code, 422)

    def test_chat_uses_retrieved_context_and_saves_history(self) -> None:
        app.dependency_overrides[get_current_user] = lambda: self.student
        retrieved = VectorSearchResult(
            chunk_id=str(uuid4()),
            document_id=str(uuid4()),
            chunk_index=0,
            text="Python resources are available.",
            score=0.9,
            metadata={"title": "Python Guide", "department": "CS"},
        )
        with (
            patch(
                "app.routes.chatbot.retrieve_context",
                new=AsyncMock(return_value=[retrieved]),
            ) as retrieve,
            patch(
                "app.routes.chatbot.generate_answer",
                new=AsyncMock(return_value="See the Python Guide."),
            ) as generate,
        ):
            response = self.client.post(
                "/chatbot/query",
                json={"question": "What Python resources are available?"},
            )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["answer"], "See the Python Guide.")
        retrieve.assert_awaited_once()
        generate.assert_awaited_once()
        context = generate.await_args.kwargs["context"]
        self.assertIn("Title: Python Guide", context[0])
        self.assertIn("Python resources are available.", context[0])
        with Session(self.engine) as db:
            self.assertEqual(
                db.scalar(select(func.count()).select_from(ChatHistory)), 1
            )


class RetrievalServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_retrieval_embeds_query_and_searches_vector_store(self) -> None:
        result = VectorSearchResult(
            chunk_id=str(uuid4()),
            document_id=str(uuid4()),
            chunk_index=2,
            text="Relevant library context.",
            score=0.8,
            metadata={"title": "Library handbook"},
        )
        vector_store = Mock(spec=VectorStore)
        vector_store.search = AsyncMock(return_value=[result])
        query_embedding = [0.25] * GEMINI_EMBEDDING_DIMENSIONS

        with patch(
            "app.rag.retrieval.embed_query",
            new=AsyncMock(return_value=query_embedding),
        ) as embed_query:
            retrieved = await retrieve_context(
                "library policies",
                db=Mock(spec=Session),
                vector_store=vector_store,
            )

        self.assertEqual(retrieved, [result])
        embed_query.assert_awaited_once_with("library policies")
        vector_store.search.assert_awaited_once_with(query_embedding, limit=5)


class EmbeddingServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_gemini_embedding_call_is_mocked_and_dimensioned(self) -> None:
        class FakeModels:
            calls = []

            async def embed_content(self, **kwargs):
                self.calls.append(kwargs)
                return SimpleNamespace(
                    embeddings=[
                        SimpleNamespace(
                            values=[0.5] * GEMINI_EMBEDDING_DIMENSIONS
                        )
                        for _ in kwargs["contents"]
                    ]
                )

        models = FakeModels()
        client = SimpleNamespace(aio=SimpleNamespace(models=models))
        with patch(
            "app.embeddings.embedding_service.get_gemini_client",
            return_value=client,
        ):
            embeddings = await embed_documents(["library chunk"])

        self.assertEqual(len(embeddings[0]), GEMINI_EMBEDDING_DIMENSIONS)
        config = models.calls[0]["config"]
        self.assertEqual(config.output_dimensionality, GEMINI_EMBEDDING_DIMENSIONS)
        self.assertEqual(config.task_type, "RETRIEVAL_DOCUMENT")


if __name__ == "__main__":
    unittest.main()
