"""user avatar_crop e banner_crop (enquadramento da foto e do fundo do perfil)

Revision ID: a1b2c3d4e5f7
Revises: c9d0e1f2a3b4
Create Date: 2026-12-09 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a1b2c3d4e5f7"
down_revision: str | None = "c9d0e1f2a3b4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # vazio = enquadramento padrão (a imagem centralizada), como já é hoje
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(sa.Column("avatar_crop", sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column("banner_crop", sa.JSON(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_column("banner_crop")
        batch_op.drop_column("avatar_crop")
