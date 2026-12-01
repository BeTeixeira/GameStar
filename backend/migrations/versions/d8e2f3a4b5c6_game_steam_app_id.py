"""game steam_app_id

Revision ID: d8e2f3a4b5c6
Revises: c7d1e2f3a4b5
Create Date: 2026-12-01 12:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'd8e2f3a4b5c6'
down_revision: Union[str, None] = 'c7d1e2f3a4b5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('games') as batch_op:
        batch_op.add_column(sa.Column('steam_app_id', sa.Integer(), nullable=True))
        batch_op.create_index('ix_games_steam_app_id', ['steam_app_id'], unique=True)


def downgrade() -> None:
    with op.batch_alter_table('games') as batch_op:
        batch_op.drop_index('ix_games_steam_app_id')
        batch_op.drop_column('steam_app_id')
