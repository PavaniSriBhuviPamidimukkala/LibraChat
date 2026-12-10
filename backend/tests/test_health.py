import asyncio
import unittest
from unittest.mock import patch

from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app.core.config import CORS_ORIGINS, REQUIRED_CORS_ORIGINS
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
        cors_middlewares = [
            middleware
            for middleware in app.user_middleware
            if middleware.cls is CORSMiddleware
        ]

        self.assertEqual(len(cors_middlewares), 1)
        cors = cors_middlewares[0]
        self.assertEqual(cors.kwargs["allow_origins"], list(CORS_ORIGINS))
        self.assertTrue(set(REQUIRED_CORS_ORIGINS).issubset(cors.kwargs["allow_origins"]))
        self.assertTrue(cors.kwargs["allow_credentials"])
        self.assertEqual(cors.kwargs["allow_methods"], ["*"])
        self.assertEqual(cors.kwargs["allow_headers"], ["*"])
        self.assertNotIn("*", cors.kwargs["allow_origins"])

    def test_auth_login_preflight_allows_both_frontend_origins(self) -> None:
        for origin in REQUIRED_CORS_ORIGINS:
            with self.subTest(origin=origin):
                response = self.client.options(
                    "/auth/login",
                    headers={
                        "Origin": origin,
                        "Access-Control-Request-Method": "POST",
                        "Access-Control-Request-Headers": "authorization,content-type",
                    },
                )

                self.assertEqual(response.status_code, 200)
                self.assertEqual(
                    response.headers.get("access-control-allow-origin"),
                    origin,
                )
                self.assertEqual(
                    response.headers.get("access-control-allow-credentials"),
                    "true",
                )
                self.assertIn(
                    "POST",
                    response.headers.get("access-control-allow-methods", "").split(", "),
                )
                allowed_headers = {
                    header.strip().lower()
                    for header in response.headers.get(
                        "access-control-allow-headers", ""
                    ).split(",")
                }
                self.assertTrue({"authorization", "content-type"}.issubset(allowed_headers))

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
