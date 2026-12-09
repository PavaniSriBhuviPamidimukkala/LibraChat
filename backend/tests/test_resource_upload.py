import unittest
from unittest.mock import AsyncMock, patch
from uuid import UUID, uuid4

import pymupdf
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.authentication.dependencies import get_current_user
from app.database.database import Base, get_db
from app.main import app
from app.models.resource import Resource, ResourceChunk
from app.models.user import User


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

    def _upload(self, content: bytes) -> object:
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

    def test_admin_upload_persists_text_and_chunks_without_embeddings(self) -> None:
        app.dependency_overrides[get_current_user] = lambda: self.admin
        with patch(
            "app.services.document_ingestion_service.embed_documents",
            new=AsyncMock(return_value=[[0.1, 0.2]]),
        ) as embed_documents:
            response = self._upload(self.pdf_data)

        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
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
            self.assertIsNone(chunk.embedding_placeholder)

    def test_invalid_pdf_is_rejected(self) -> None:
        app.dependency_overrides[get_current_user] = lambda: self.admin
        response = self._upload(b"not a PDF")
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
