"""project invitations, AI connections, congress radar

Revision ID: 0002_team_ai_radar
Revises: 0001_login_tokens
Create Date: 2026-12-17

On a database built by create_all (development) these tables already exist:
stamp it instead of running this revision. In production, run it after 0001.
The `projectrole` enum is shared with project_members and must already exist.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0002_team_ai_radar"
down_revision = "0001_login_tokens"
branch_labels = None
depends_on = None

UUID = postgresql.UUID(as_uuid=True)


def upgrade() -> None:
    op.create_table(
        "project_invitations",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("project_id", UUID, sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("role", postgresql.ENUM(name="projectrole", create_type=False), nullable=False),
        sa.Column("invited_by", UUID, sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("accepted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_project_invitations_project_id", "project_invitations", ["project_id"])
    op.create_index("ix_project_invitations_email", "project_invitations", ["email"])

    op.create_table(
        "ai_connections",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("user_id", UUID, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("provider", sa.String(32), nullable=False),
        sa.Column("label", sa.String(80), nullable=False),
        sa.Column("key_ciphertext", sa.Text, nullable=True),
        sa.Column("key_hint", sa.String(8), nullable=True),
        sa.Column("base_url", sa.String(512), nullable=True),
        sa.Column("model", sa.String(120), nullable=True),
        sa.Column("is_default", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("user_id", "provider", "label", name="uq_ai_conn_user_provider_label"),
    )
    op.create_index("ix_ai_connections_user_id", "ai_connections", ["user_id"])

    op.create_table(
        "congresses",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("organizer", sa.String(255), nullable=True),
        sa.Column("start_date", sa.Date, nullable=True),
        sa.Column("end_date", sa.Date, nullable=True),
        sa.Column("location", sa.String(255), nullable=True),
        sa.Column("format", sa.String(20), nullable=True),
        sa.Column("abstract_deadline", sa.Date, nullable=True),
        sa.Column("registration_deadline", sa.Date, nullable=True),
        sa.Column("topics", postgresql.JSONB, nullable=True),
        sa.Column("official_url", sa.String(512), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="to_verify"),
        sa.Column("verified_at", sa.Date, nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_congresses_start_date", "congresses", ["start_date"])
    op.create_index("ix_congresses_abstract_deadline", "congresses", ["abstract_deadline"])

    op.create_table(
        "congress_watches",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("user_id", UUID, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("congress_id", UUID, sa.ForeignKey("congresses.id", ondelete="CASCADE"), nullable=False),
        sa.UniqueConstraint("user_id", "congress_id", name="uq_congress_watch"),
    )
    op.create_index("ix_congress_watches_user_id", "congress_watches", ["user_id"])


def downgrade() -> None:
    op.drop_table("congress_watches")
    op.drop_table("congresses")
    op.drop_table("ai_connections")
    op.drop_table("project_invitations")
