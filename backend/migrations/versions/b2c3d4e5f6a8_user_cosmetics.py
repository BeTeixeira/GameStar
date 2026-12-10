"""personalização do perfil: itens resgatados (user_cosmetics) e itens equipados em users

Revision ID: b2c3d4e5f6a8
Revises: a1b2c3d4e5f7
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b2c3d4e5f6a8"
down_revision: str | None = "a1b2c3d4e5f7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "user_cosmetics",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=10), nullable=False),
        sa.Column("item_id", sa.String(length=40), nullable=False),
        sa.Column(
            "redeemed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "kind", "item_id", name="uq_user_cosmetic"),
    )
    with op.batch_alter_table("user_cosmetics", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_user_cosmetics_user_id"), ["user_id"], unique=False)

    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(sa.Column("theme_id", sa.String(length=40), nullable=True))
        batch_op.add_column(sa.Column("border_id", sa.String(length=40), nullable=True))
        batch_op.add_column(sa.Column("name_style_id", sa.String(length=40), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_column("name_style_id")
        batch_op.drop_column("border_id")
        batch_op.drop_column("theme_id")

    with op.batch_alter_table("user_cosmetics", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_user_cosmetics_user_id"))
    op.drop_table("user_cosmetics")
