"""game category and styles

Revision ID: d0e1f2a3b4c5
Revises: b8c9d0e1f2a3
Create Date: 2026-12-08 16:00:00.000000

Categoria principal e estilos do jogo, da planilha de categorias. O gênero antigo fica.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d0e1f2a3b4c5"
down_revision: str | None = "b8c9d0e1f2a3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.add_column(sa.Column("category", sa.String(length=60), nullable=True))
        batch_op.add_column(sa.Column("styles", sa.JSON(), nullable=False, server_default="[]"))
        batch_op.create_index("ix_games_category", ["category"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.drop_index("ix_games_category")
        batch_op.drop_column("styles")
        batch_op.drop_column("category")
