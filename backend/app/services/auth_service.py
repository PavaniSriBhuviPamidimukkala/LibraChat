from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.authentication.jwt import create_access_token
from app.authentication.password import hash_password, verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


class RegistrationDatabaseError(Exception):
    pass


_DUMMY_PASSWORD_HASH = hash_password("unused-dummy-password")


def _is_email_integrity_error(exc: IntegrityError) -> bool:
    original = exc.orig
    constraint_name = getattr(original, "constraint_name", None)
    if constraint_name in {"uq_users_email_lower", "users_email_key"}:
        return True

    diagnostic = getattr(original, "diag", None)
    diagnostic_constraint = getattr(diagnostic, "constraint_name", None)
    if diagnostic_constraint in {"uq_users_email_lower", "users_email_key"}:
        return True

    message = str(original).lower()
    return (
        "uq_users_email_lower" in message
        or "users.email" in message
        or "users_email_key" in message
    )


def register_user(db: Session, request: RegisterRequest) -> User:
    user = User(
        name=request.name,
        email=str(request.email).lower(),
        password_hash=hash_password(request.password.get_secret_value()),
        role="student",
        department=request.department,
    )
    db.add(user)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if _is_email_integrity_error(exc):
            raise EmailAlreadyRegisteredError from exc
        raise RegistrationDatabaseError from exc

    db.refresh(user)
    return user


def authenticate_user(db: Session, request: LoginRequest) -> str:
    email = str(request.email).lower()
    user = db.scalar(select(User).where(func.lower(User.email) == email))

    if user is None:
        verify_password(
            request.password.get_secret_value(),
            _DUMMY_PASSWORD_HASH,
        )
        raise InvalidCredentialsError

    if not verify_password(
        request.password.get_secret_value(), user.password_hash
    ):
        raise InvalidCredentialsError

    return create_access_token(str(user.id), user.role)
