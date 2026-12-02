"""Erro inesperado numa rota: resposta 500 genérica e nada gravado no banco.

A suíte troca get_db_session por uma sessão de teste, então o commit/rollback de
verdade (session_scope em app/infrastructure/database.py, usado por get_db_session)
é testado aqui à parte, num banco SQLite em memória próprio.
"""

import uuid
from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.domain.models.game import Game
from app.infrastructure.database import Base, session_scope
from main import app

_BOOM_PATH = "/__test__/boom"


@pytest.fixture
async def boom_client() -> AsyncGenerator[AsyncClient, None]:
    async def boom() -> None:
        raise RuntimeError("segredo interno que não pode vazar")

    app.add_api_route(_BOOM_PATH, boom, methods=["GET"])
    # raise_app_exceptions=False: o Starlette relança o erro depois de responder o 500
    transport = ASGITransport(app=app, raise_app_exceptions=False)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac
    finally:
        app.router.routes[:] = [
            r for r in app.router.routes if getattr(r, "path", None) != _BOOM_PATH
        ]


async def test_unexpected_error_returns_generic_500(boom_client: AsyncClient) -> None:
    resp = await boom_client.get(_BOOM_PATH)
    assert resp.status_code == 500
    assert resp.json() == {"detail": "An unexpected error occurred."}
    assert "segredo" not in resp.text


@pytest.fixture
async def session_factory() -> AsyncGenerator[async_sessionmaker[AsyncSession], None]:
    # banco em memória só deste teste (StaticPool: todas as sessões veem o mesmo banco)
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", poolclass=StaticPool)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield async_sessionmaker(bind=engine, expire_on_commit=False)
    await engine.dispose()


async def _titles(factory: async_sessionmaker[AsyncSession]) -> list[str]:
    async with factory() as session:
        return list((await session.execute(select(Game.title))).scalars().all())


async def test_session_scope_commits_on_success(
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with session_scope(session_factory) as session:
        session.add(Game(id=uuid.uuid4(), title="Gravado"))
        await session.flush()

    assert await _titles(session_factory) == ["Gravado"]


async def test_session_scope_rolls_back_on_error(
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    # simula a rota falhando depois de já ter escrito no banco
    with pytest.raises(RuntimeError):
        async with session_scope(session_factory) as session:
            session.add(Game(id=uuid.uuid4(), title="Não pode ficar"))
            await session.flush()
            raise RuntimeError("falhou no meio")

    assert await _titles(session_factory) == []
