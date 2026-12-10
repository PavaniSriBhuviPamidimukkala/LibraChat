"""Add normalized unique user email index.

Revision ID: c8f2a1b4d6e7
Revises: 071f15d6a002
Create Date: 2026-12-10

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c8f2a1b4d6e7"
down_revision: Union[str, Sequence[str], None] = "071f15d6a002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()

    if bind.dialect.name == "postgresql":
        duplicate_query = sa.text(
            """
            SELECT lower(btrim(email)) AS normalized_email, count(*) AS duplicate_count
            FROM users
            GROUP BY lower(btrim(email))
            HAVING count(*) > 1
            """
        )
    else:
        duplicate_query = sa.text(
            """
            SELECT lower(trim(email)) AS normalized_email, count(*) AS duplicate_count
            FROM users
            GROUP BY lower(trim(email))
            HAVING count(*) > 1
            """
        )

    duplicates = list(bind.execute(duplicate_query))
    if duplicates:
        raise RuntimeError(
            "Cannot add normalized email uniqueness: duplicate normalized "
            f"email records exist ({len(duplicates)} groups)."
        )

    if bind.dialect.name == "postgresql":
        op.execute("UPDATE users SET email = lower(btrim(email))")
    else:
        op.execute("UPDATE users SET email = lower(trim(email))")

    op.create_index(
        "uq_users_email_lower",
        "users",
        [sa.text("lower(email)")],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("uq_users_email_lower", table_name="users")
