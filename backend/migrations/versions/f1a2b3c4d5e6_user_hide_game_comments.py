"""user hide_game_comments (perfil privado esconde também os comentários nos jogos)

Revision ID: f1a2b3c4d5e6
Revises: e9f3a4b5c6d7
Create Date: 2026-12-01 23:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "f1a2b3c4d5e6"
down_revision: str | None = "e9f3a4b5c6d7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # padrão false: ninguém tem comentário escondido até ligar a opção no app
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(
            sa.Column(
                "hide_game_comments", sa.Boolean(), server_default=sa.false(), nullable=False
            )
        )


def downgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_column("hide_game_comments")
