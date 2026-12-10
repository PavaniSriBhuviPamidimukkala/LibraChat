import asyncio
import unittest
from unittest.mock import patch

from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app.core.config import CORS_ORIGINS
from app.main import app, lifespan


class HealthTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()

    def test_database_health_returns_ok_when_database_is_reachable(self) -> None:
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
        )
        try:
            with patch("app.routes.health.create_database_engine", return_value=engine):
                response = self.client.get("/health")
        finally:
            engine.dispose()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok", "database": "ok"})

    def test_database_health_hides_connection_error_details(self) -> None:
        with patch(
            "app.routes.health.create_database_engine",
            side_effect=RuntimeError("connection string contains private details"),
        ):
            response = self.client.get("/health")

        self.assertEqual(response.status_code, 503)
        self.assertEqual(
            response.json(),
            {"detail": "Database connection unavailable."},
        )
        self.assertNotIn("private details", response.text)

    def test_cors_is_restricted_to_explicit_configured_origins(self) -> None:
        cors = next(
            middleware
            for middleware in app.user_middleware
            if middleware.cls is CORSMiddleware
        )

        self.assertEqual(cors.kwargs["allow_origins"], list(CORS_ORIGINS))
        self.assertFalse(cors.kwargs["allow_credentials"])
        self.assertNotIn("*", cors.kwargs["allow_origins"])

    def test_lifespan_validates_jwt_configuration(self) -> None:
        async def start_and_stop():
            async with lifespan(app):
                pass

        with (
            patch("app.main.validate_jwt_configuration") as validate,
            patch("app.main.initialize_local_database"),
            patch("app.main.close_gemini_client", return_value=None),
        ):
            asyncio.run(start_and_stop())

        validate.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
