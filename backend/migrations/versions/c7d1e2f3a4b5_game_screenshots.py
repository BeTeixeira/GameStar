"""game screenshots

Revision ID: c7d1e2f3a4b5
Revises: 9aa9f14e7137
Create Date: 2026-11-28 20:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'c7d1e2f3a4b5'
down_revision: Union[str, None] = '9aa9f14e7137'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('games') as batch_op:
        batch_op.add_column(sa.Column('screenshots', sa.JSON(), server_default='[]', nullable=False))


def downgrade() -> None:
    with op.batch_alter_table('games') as batch_op:
        batch_op.drop_column('screenshots')
