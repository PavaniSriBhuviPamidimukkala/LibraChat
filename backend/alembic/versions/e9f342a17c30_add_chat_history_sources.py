"""Persist cited sources with chat history.

Revision ID: e9f342a17c30
Revises: c8f2a1b4d6e7
Create Date: 2026-12-10

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e9f342a17c30"
down_revision: Union[str, Sequence[str], None] = "c8f2a1b4d6e7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "chat_history",
        sa.Column(
            "sources",
            sa.JSON(),
            server_default=sa.text("'[]'"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("chat_history", "sources")
