"""game platforms

Revision ID: e1f2a3b4c5d6
Revises: c3d4e5f6a7b9
Create Date: 2026-12-18 10:00:00.000000

Plataformas do jogo (Steam, Xbox, Switch...), para o filtro do catálogo.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "e1f2a3b4c5d6"
down_revision: str | None = "c3d4e5f6a7b9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.add_column(sa.Column("platforms", sa.JSON(), nullable=False, server_default="[]"))


def downgrade() -> None:
    with op.batch_alter_table("games") as batch_op:
        batch_op.drop_column("platforms")
