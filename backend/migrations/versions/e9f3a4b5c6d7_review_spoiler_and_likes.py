"""review spoiler flag and review likes

Revision ID: e9f3a4b5c6d7
Revises: d8e2f3a4b5c6
Create Date: 2026-12-01 18:00:00.000000
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "e9f3a4b5c6d7"
down_revision: Union[str, None] = "d8e2f3a4b5c6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("reviews") as batch_op:
        batch_op.add_column(
            sa.Column("is_spoiler", sa.Boolean(), server_default=sa.false(), nullable=False)
        )
    op.create_table(
        "review_likes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("review_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["review_id"], ["reviews.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("review_id", "user_id", name="uq_review_like"),
    )
    op.create_index("ix_review_likes_review_id", "review_likes", ["review_id"], unique=False)
    op.create_index("ix_review_likes_user_id", "review_likes", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_review_likes_user_id", table_name="review_likes")
    op.drop_index("ix_review_likes_review_id", table_name="review_likes")
    op.drop_table("review_likes")
    with op.batch_alter_table("reviews") as batch_op:
        batch_op.drop_column("is_spoiler")
