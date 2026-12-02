"""SQLite (testes e modo demonstração): ponto de salvamento não pode gravar de vez.

O driver sqlite3 do Python não abre a transação antes de um SAVEPOINT, então o
RELEASE gravava tudo na hora, mesmo que a requisição desse erro depois. O cadastro
(UserRepository) e a curtida (ReviewRepository) usam begin_nested().
"""

import uuid
from collections.abc import AsyncGenerator

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.domain.models.game import Game
from app.infrastructure.database import Base, configure_sqlite


@pytest.fixture
async def factory() -> AsyncGenerator[async_sessionmaker[AsyncSession], None]:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", poolclass=StaticPool)
    configure_sqlite(engine)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield async_sessionmaker(bind=engine, expire_on_commit=False)
    await engine.dispose()


async def _titles(factory: async_sessionmaker[AsyncSession]) -> list[str]:
    async with factory() as session:
        return list((await session.execute(select(Game.title))).scalars().all())


async def test_savepoint_is_undone_when_the_request_rolls_back(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    async with factory() as session:
        async with session.begin_nested():
            session.add(Game(id=uuid.uuid4(), title="Dentro do savepoint"))
        await session.rollback()

    assert await _titles(factory) == []


async def test_savepoint_is_kept_when_the_request_commits(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    async with factory() as session:
        async with session.begin_nested():
            session.add(Game(id=uuid.uuid4(), title="Gravado"))
        await session.commit()

    assert await _titles(factory) == ["Gravado"]


async def test_foreign_keys_stay_on(factory: async_sessionmaker[AsyncSession]) -> None:
    async with factory() as session:
        assert (await session.execute(select(1).select_from(Game))).all() == []
        pragma = await session.connection()
        result = await pragma.exec_driver_sql("PRAGMA foreign_keys")
        assert result.scalar() == 1
