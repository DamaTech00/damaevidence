"""login_tokens table for passwordless sign-in

Revision ID: 0001_login_tokens
Revises:
Create Date: 2026-12-17

This is the first Alembic revision in the project. Until now the schema was
produced by Base.metadata.create_all on startup, which main.py still does in
development. In production, stamp the existing database with this revision's
down_revision (none) before upgrading, or run `alembic stamp head` if the
table is already present.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001_login_tokens"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "login_tokens",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            nullable=False,
        ),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_login_tokens_email", "login_tokens", ["email"])
    op.create_index(
        "ix_login_tokens_token_hash", "login_tokens", ["token_hash"], unique=True
    )


def downgrade() -> None:
    op.drop_index("ix_login_tokens_token_hash", table_name="login_tokens")
    op.drop_index("ix_login_tokens_email", table_name="login_tokens")
    op.drop_table("login_tokens")
