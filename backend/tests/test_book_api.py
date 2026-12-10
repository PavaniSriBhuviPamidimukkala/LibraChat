import unittest
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.authentication.dependencies import get_current_user
from app.database.database import Base, get_db
from app.main import app
from app.models.user import User


class BookAPITests(unittest.TestCase):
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
                email="admin@example.edu",
                password_hash="test",
                role="admin",
            )
            self.student = User(
                id=uuid4(),
                name="Student",
                email="student@example.edu",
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

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()
        self.engine.dispose()

    def test_book_routes_enforce_auth_and_admin_crud(self) -> None:
        self.assertEqual(self.client.get("/books").status_code, 401)

        app.dependency_overrides[get_current_user] = lambda: self.student
        self.assertEqual(self.client.get("/books").status_code, 200)
        forbidden = self.client.post(
            "/books",
            json={"title": "Algorithms", "author": "A. Author"},
        )
        self.assertEqual(forbidden.status_code, 403)

        app.dependency_overrides[get_current_user] = lambda: self.admin
        payload = {
            "title": "Algorithms",
            "author": "A. Author",
            "isbn": "9780000000001",
            "department": "CS",
            "semester": "1",
            "description": "An algorithms textbook.",
            "availability": True,
        }
        created = self.client.post("/books", json=payload)
        self.assertEqual(created.status_code, 201, created.text)
        book_id = created.json()["id"]

        searched = self.client.get("/books/search", params={"title": "algo", "author": "author"})
        self.assertEqual(searched.status_code, 200, searched.text)
        self.assertEqual([book["id"] for book in searched.json()], [book_id])

        duplicate = self.client.post("/books", json=payload)
        self.assertEqual(duplicate.status_code, 409, duplicate.text)

        updated_payload = {**payload, "title": "Updated Algorithms"}
        updated = self.client.put(f"/books/{book_id}", json=updated_payload)
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["title"], "Updated Algorithms")

        deleted = self.client.delete(f"/books/{book_id}")
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(self.client.get("/books").json(), [])
        self.assertEqual(self.client.delete(f"/books/{book_id}").status_code, 404)

    def test_invalid_book_payload_is_rejected(self) -> None:
        app.dependency_overrides[get_current_user] = lambda: self.admin
        response = self.client.post("/books", json={"title": "", "author": "A. Author"})
        self.assertEqual(response.status_code, 422, response.text)


if __name__ == "__main__":
    unittest.main()
