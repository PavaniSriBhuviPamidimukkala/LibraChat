import re

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator


EMAIL_PATTERN = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)


def validate_email_address(email: str) -> str:
    value = email.strip()
    if len(value) > 320 or not EMAIL_PATTERN.fullmatch(value):
        raise ValueError("Invalid email address.")
    if ".." in value:
        raise ValueError("Invalid email address.")
    return value


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=255)
    email: str = Field(max_length=320)
    password: SecretStr = Field(min_length=12)
    department: str | None = Field(default=None, max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email(cls, email: str) -> str:
        return validate_email_address(email)

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, password: SecretStr) -> SecretStr:
        value = password.get_secret_value()
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        if not any(character.islower() for character in value):
            raise ValueError("Password must contain a lowercase letter.")
        if not any(character.isupper() for character in value):
            raise ValueError("Password must contain an uppercase letter.")
        if not any(character.isdigit() for character in value):
            raise ValueError("Password must contain a digit.")
        return password


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(max_length=320)
    password: SecretStr = Field(min_length=1)

    @field_validator("email")
    @classmethod
    def validate_email(cls, email: str) -> str:
        return validate_email_address(email)

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, password: SecretStr) -> SecretStr:
        if len(password.get_secret_value().encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return password


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
