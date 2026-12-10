import unittest
from datetime import timedelta
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database.database import Base, get_db
from app.main import app
from app.routes.auth import auth_rate_limiter
from app.services.auth_service import (
    InvalidCredentialsError,
    RegistrationDatabaseError,
)
from app.authentication.password import verify_password
from app.authentication.jwt import (
    AUDIENCE,
    ISSUER,
    create_access_token,
    decode_access_token,
)


class AuthRegistrationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)

        def override_db():
            with Session(self.engine, expire_on_commit=False) as db:
                yield db

        app.dependency_overrides[get_db] = override_db
        self.client = TestClient(app)
        auth_rate_limiter.clear()

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()
        auth_rate_limiter.clear()
        self.engine.dispose()

    def test_registration_does_not_require_jwt_configuration(self) -> None:
        with patch("app.authentication.jwt.JWT_SECRET", ""):
            response = self.client.post(
                "/auth/register",
                json={
                    "name": "Test Student",
                    "email": "student@example.test",
                    "password": "SecurePassword1",
                },
            )

        self.assertEqual(response.status_code, 201, response.text)

    def test_malformed_password_hash_is_invalid_credentials(self) -> None:
        self.assertFalse(
            verify_password(
                "secure-password",
                "not-a-bcrypt-password-hash",
            )
        )

    def test_login_for_unknown_email_still_verifies_a_password(self) -> None:
        with patch(
            "app.services.auth_service.verify_password",
            return_value=False,
        ) as verify:
            response = self.client.post(
                "/auth/login",
                json={
                    "email": "unknown@example.test",
                    "password": "SecurePassword1",
                },
            )

        self.assertEqual(response.status_code, 401, response.text)
        verify.assert_called_once()

    def test_mixed_case_email_registration_is_duplicate(self) -> None:
        first_response = self.client.post(
            "/auth/register",
            json={
                "name": "Test Student",
                "email": "Mixed.Email@example.test",
                "password": "SecurePassword1",
            },
        )
        second_response = self.client.post(
            "/auth/register",
            json={
                "name": "Another Student",
                "email": "mixed.email@EXAMPLE.TEST",
                "password": "SecurePassword1",
            },
        )

        self.assertEqual(first_response.status_code, 201, first_response.text)
        self.assertEqual(second_response.status_code, 409, second_response.text)

    def test_registration_rejects_weak_password(self) -> None:
        response = self.client.post(
        "/auth/register",
        json={
            "name": "Test Student",
            "email": "weak@example.test",
            "password": "password",
        },
        )

        self.assertEqual(response.status_code, 422, response.text)

    def test_student_registration_login_profile_and_invalid_credentials(self) -> None:
        secret = "local-test-secret-with-at-least-32-bytes"
        with patch("app.authentication.jwt.JWT_SECRET", secret):
            registration = self.client.post(
                "/auth/register",
                json={
                    "name": "Flow Student",
                    "email": "flow-student@example.edu",
                    "password": "SecurePassword1",
                },
            )
            self.assertEqual(registration.status_code, 201, registration.text)
            self.assertEqual(registration.json()["role"], "student")

            login = self.client.post(
                "/auth/login",
                json={
                    "email": "flow-student@example.edu",
                    "password": "SecurePassword1",
                },
            )
            self.assertEqual(login.status_code, 200, login.text)
            token = login.json()["access_token"]

            profile = self.client.get(
                "/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
            self.assertEqual(profile.status_code, 200, profile.text)
            self.assertEqual(profile.json()["email"], "flow-student@example.edu")

            invalid_login = self.client.post(
                "/auth/login",
                json={
                    "email": "flow-student@example.edu",
                    "password": "WrongPassword1",
                },
            )
            self.assertEqual(invalid_login.status_code, 401, invalid_login.text)

            expired_token = create_access_token(
                str(registration.json()["id"]),
                "student",
                expires_delta=timedelta(seconds=-1),
            )
            expired_profile = self.client.get(
                "/auth/me",
                headers={"Authorization": f"Bearer {expired_token}"},
            )
            self.assertEqual(expired_profile.status_code, 401, expired_profile.text)

    def test_access_token_contains_scoped_claims(self) -> None:
        token = create_access_token("00000000-0000-0000-0000-000000000001", "student")

        claims = decode_access_token(token)

        self.assertEqual(claims["iss"], ISSUER)
        self.assertEqual(claims["aud"], AUDIENCE)
        self.assertTrue(claims["jti"])

    def test_registration_database_integrity_error_is_not_duplicate_email(self) -> None:
        with patch(
            "app.routes.auth.register_user",
            side_effect=RegistrationDatabaseError,
        ):
            response = self.client.post(
                "/auth/register",
                json={
                    "name": "Test Student",
                    "email": "database-error@example.test",
                    "password": "SecurePassword1",
                },
            )

        self.assertEqual(response.status_code, 503, response.text)

    def test_login_is_rate_limited_by_ip_and_email(self) -> None:
        with patch(
            "app.routes.auth.authenticate_user",
            side_effect=InvalidCredentialsError,
        ):
            responses = [
                self.client.post(
                    "/auth/login",
                    json={
                        "email": "limited@example.test",
                        "password": "SecurePassword1",
                    },
                )
                for _ in range(11)
            ]

        self.assertEqual(responses[9].status_code, 401)
        self.assertEqual(responses[10].status_code, 429)
        self.assertIn("Retry-After", responses[10].headers)
