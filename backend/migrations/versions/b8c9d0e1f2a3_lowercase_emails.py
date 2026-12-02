"""e-mails em minúsculas (com cópia dos originais para poder desfazer)

Revision ID: b8c9d0e1f2a3
Revises: a7b8c9d0e1f2
Create Date: 2026-12-02 03:00:00.000000

Passa para minúsculas os e-mails com maiúscula. Contas antigas que só diferem nas
maiúsculas ("Caio@" e "caio@") ficam como estão: juntá-las quebraria o índice único e
a API não subiria. O login acha as duas mesmo assim (UserRepository.get_by_email).
O e-mail original de cada conta alterada fica em backup_users_email_20261202; o
downgrade devolve os originais a partir dela.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b8c9d0e1f2a3"
down_revision: str | None = "a7b8c9d0e1f2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

BACKUP_TABLE = "backup_users_email_20261202"

# Contas cujo e-mail tem maiúscula e que não colidem com outra conta em minúsculas
_TO_CHANGE = """
    SELECT u.id, u.email FROM users u
    WHERE u.email <> lower(u.email)
      AND NOT EXISTS (
        SELECT 1 FROM users other
        WHERE other.id <> u.id AND lower(other.email) = lower(u.email)
      )
"""


def upgrade() -> None:
    op.create_table(
        BACKUP_TABLE,
        sa.Column("user_id", sa.Uuid(), primary_key=True),
        sa.Column("email", sa.String(length=255), nullable=False),
    )
    op.execute(f"INSERT INTO {BACKUP_TABLE} (user_id, email) {_TO_CHANGE}")
    op.execute(
        f"UPDATE users SET email = lower(email) WHERE id IN (SELECT user_id FROM {BACKUP_TABLE})"
    )


def downgrade() -> None:
    original = f"SELECT b.email FROM {BACKUP_TABLE} b WHERE b.user_id = users.id"
    op.execute(
        f"UPDATE users SET email = ({original})"
        f" WHERE id IN (SELECT user_id FROM {BACKUP_TABLE})"
    )
    op.drop_table(BACKUP_TABLE)
