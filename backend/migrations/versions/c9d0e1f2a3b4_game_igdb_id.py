"""game igdb_id

Revision ID: c9d0e1f2a3b4
Revises: d0e1f2a3b4c5
Create Date: 2026-12-08 12:00:00.000000

Número do jogo no IGDB, para a importação pelo admin não cadastrar o mesmo jogo duas
vezes (igual ao steam_app_id).
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c9d0e1f2a3b4"
down_revision: str | None = "d0e1f2a3b4c5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.add_column(sa.Column("igdb_id", sa.Integer(), nullable=True))
        batch_op.create_index("ix_games_igdb_id", ["igdb_id"], unique=True)


def downgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.drop_index("ix_games_igdb_id")
        batch_op.drop_column("igdb_id")
