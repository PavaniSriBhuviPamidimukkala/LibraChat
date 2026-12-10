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


class ResourceAPITests(unittest.TestCase):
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
                email="resource-admin@example.edu",
                password_hash="test",
                role="admin",
            )
            self.student = User(
                id=uuid4(),
                name="Student",
                email="resource-student@example.edu",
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

    def test_resource_routes_enforce_admin_crud(self) -> None:
        self.assertEqual(self.client.get("/resources").status_code, 401)

        app.dependency_overrides[get_current_user] = lambda: self.student
        self.assertEqual(self.client.get("/resources").status_code, 200)
        forbidden = self.client.post(
            "/resources",
            json={"title": "Course Notes", "type": "notes", "content": "Text"},
        )
        self.assertEqual(forbidden.status_code, 403)

        app.dependency_overrides[get_current_user] = lambda: self.admin
        payload = {
            "title": "Course Notes",
            "type": "notes",
            "department": "CS",
            "semester": "1",
            "content": "Text",
        }
        created = self.client.post("/resources", json=payload)
        self.assertEqual(created.status_code, 201, created.text)
        resource_id = created.json()["id"]
        self.assertEqual(created.json()["uploaded_by"], str(self.admin.id))

        listed = self.client.get("/resources")
        self.assertEqual(listed.status_code, 200, listed.text)
        self.assertEqual([resource["id"] for resource in listed.json()], [resource_id])

        updated_payload = {**payload, "title": "Updated Notes"}
        updated = self.client.put(f"/resources/{resource_id}", json=updated_payload)
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["title"], "Updated Notes")

        deleted = self.client.delete(f"/resources/{resource_id}")
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(self.client.get("/resources").json(), [])
        self.assertEqual(self.client.delete(f"/resources/{resource_id}").status_code, 404)


if __name__ == "__main__":
    unittest.main()
