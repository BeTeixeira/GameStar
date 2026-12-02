"""Push só sai depois que a ação foi gravada, e sem segurar a resposta.

Antes, o push era enviado no meio da requisição: a resposta esperava o Expo (até 5 s)
e, se a gravação falhasse depois, a pessoa recebia aviso de algo que não aconteceu.
"""

import uuid
from collections.abc import AsyncGenerator

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.security import hash_password
from app.domain.models.notification import Notification, NotificationType, PushToken
from app.domain.models.user import User, UserRole
from app.infrastructure.database import (
    Base,
    configure_sqlite,
    run_after_commit,
    session_scope,
    wait_for_background_tasks,
)
from app.infrastructure.repositories.notification_repository import NotificationRepository
from app.services.notification_service import NotificationService


class FakeSender:
    """Registra os envios; devolve como "aparelho desinstalado" os tokens em `dead`."""

    def __init__(self, dead: list[str] | None = None) -> None:
        self.calls: list[list[str]] = []
        self._dead = dead or []

    async def send(self, tokens: list[str], title: str, body: str, data: dict) -> list[str]:
        self.calls.append(tokens)
        return [t for t in tokens if t in self._dead]


@pytest.fixture
async def factory(monkeypatch) -> AsyncGenerator[async_sessionmaker[AsyncSession], None]:
    monkeypatch.setattr(settings, "push_enabled", True)
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", poolclass=StaticPool)
    configure_sqlite(engine)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield async_sessionmaker(bind=engine, expire_on_commit=False)
    await engine.dispose()


async def _user_with_tokens(
    factory: async_sessionmaker[AsyncSession], *tokens: str
) -> uuid.UUID:
    user_id = uuid.uuid4()
    async with session_scope(factory) as session:
        session.add(
            User(
                id=user_id,
                username=f"u_{user_id.hex[:8]}",
                email=f"{user_id.hex[:8]}@example.com",
                hashed_password=hash_password("Senha12345"),
                role=UserRole.user,
            )
        )
        await session.flush()
        for token in tokens:
            session.add(PushToken(token=token, user_id=user_id, platform="android"))
    return user_id


def _service(
    session: AsyncSession,
    sender: FakeSender,
    cleaned: list[list[str]] | None = None,
) -> NotificationService:
    async def cleanup(tokens: list[str]) -> None:
        if cleaned is not None:
            cleaned.append(tokens)

    return NotificationService(
        NotificationRepository(session),
        sender,  # type: ignore[arg-type]
        defer=lambda task: run_after_commit(session, task),
        clean_dead_tokens=cleanup,
    )


async def test_push_goes_out_only_after_commit(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    user_id = await _user_with_tokens(factory, "ExponentPushToken[a]")
    sender = FakeSender()

    async with session_scope(factory) as session:
        await _service(session, sender).notify(
            user_id, NotificationType.friend_request, "Pedido", "Alguém quer ser seu amigo"
        )
        assert sender.calls == []  # ainda dentro da transação: nada enviado

    await wait_for_background_tasks()
    assert sender.calls == [["ExponentPushToken[a]"]]


async def test_no_push_when_the_action_is_rolled_back(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    user_id = await _user_with_tokens(factory, "ExponentPushToken[b]")
    sender = FakeSender()

    with pytest.raises(RuntimeError):
        async with session_scope(factory) as session:
            await _service(session, sender).notify(
                user_id, NotificationType.friend_request, "Pedido", "Corpo"
            )
            raise RuntimeError("a gravação falhou depois do aviso")

    await wait_for_background_tasks()
    assert sender.calls == []
    async with factory() as session:
        assert (await session.execute(select(Notification))).scalars().all() == []


async def test_dead_tokens_are_cleaned_after_the_push(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    user_id = await _user_with_tokens(
        factory, "ExponentPushToken[vivo]", "ExponentPushToken[morto]"
    )
    sender = FakeSender(dead=["ExponentPushToken[morto]"])
    cleaned: list[list[str]] = []

    async with session_scope(factory) as session:
        await _service(session, sender, cleaned).notify(
            user_id, NotificationType.friend_request, "Pedido", "Corpo"
        )

    await wait_for_background_tasks()
    assert cleaned == [["ExponentPushToken[morto]"]]


async def test_a_failing_background_task_does_not_break_the_others(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    ran: list[str] = []

    async def broken() -> None:
        raise RuntimeError("falhou")

    async def fine() -> None:
        ran.append("ok")

    async with session_scope(factory) as session:
        run_after_commit(session, broken)
        run_after_commit(session, fine)

    await wait_for_background_tasks()
    assert ran == ["ok"]
