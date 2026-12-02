"""Foto e fundo do perfil só são apagados do armazenamento depois que a mudança foi gravada.

Antes, ao excluir a conta ou trocar a foto, o arquivo era apagado primeiro: se a
gravação no banco falhasse, a conta ficava apontando para uma imagem que não existe mais.
"""

import uuid
from collections.abc import AsyncGenerator

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.domain.models.user import User, UserRole
from app.infrastructure.database import (
    Base,
    configure_sqlite,
    run_after_commit,
    session_scope,
    wait_for_background_tasks,
)
from app.infrastructure.repositories.user_repository import UserRepository
from app.infrastructure.storage import ImageKind, ImageStorage
from app.services.user_service import UserService

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16


class FakeStorage(ImageStorage):
    def __init__(self) -> None:
        self.deleted: list[str | None] = []

    async def save(self, kind: ImageKind, data: bytes) -> str:
        return f"/uploads/{kind}/{uuid.uuid4().hex}.png"

    async def delete(self, url: str | None) -> None:
        if url:
            self.deleted.append(url)


@pytest.fixture
async def factory() -> AsyncGenerator[async_sessionmaker[AsyncSession], None]:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", poolclass=StaticPool)
    configure_sqlite(engine)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield async_sessionmaker(bind=engine, expire_on_commit=False)
    await engine.dispose()


async def _user(factory: async_sessionmaker[AsyncSession]) -> uuid.UUID:
    user_id = uuid.uuid4()
    async with session_scope(factory) as session:
        session.add(
            User(
                id=user_id,
                username=f"u_{user_id.hex[:8]}",
                email=f"{user_id.hex[:8]}@example.com",
                hashed_password=hash_password("Senha12345"),
                role=UserRole.user,
                avatar_url="/uploads/avatars/velha.png",
                banner_url="/uploads/banners/velho.png",
            )
        )
    return user_id


def _service(session: AsyncSession, storage: FakeStorage) -> UserService:
    return UserService(
        UserRepository(session), storage, defer=lambda task: run_after_commit(session, task)
    )


async def test_deleting_the_account_removes_images_only_after_commit(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    user_id = await _user(factory)
    storage = FakeStorage()

    async with session_scope(factory) as session:
        await _service(session, storage).delete_user(user_id)
        assert storage.deleted == []

    await wait_for_background_tasks()
    assert sorted(storage.deleted) == ["/uploads/avatars/velha.png", "/uploads/banners/velho.png"]


async def test_failed_account_deletion_keeps_the_images(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    user_id = await _user(factory)
    storage = FakeStorage()

    with pytest.raises(RuntimeError):
        async with session_scope(factory) as session:
            await _service(session, storage).delete_user(user_id)
            raise RuntimeError("o banco falhou depois")

    await wait_for_background_tasks()
    assert storage.deleted == []
    async with factory() as session:
        assert (await session.execute(select(User).where(User.id == user_id))).scalar_one()


async def test_new_photo_removes_the_old_file_only_after_commit(
    factory: async_sessionmaker[AsyncSession],
) -> None:
    user_id = await _user(factory)
    storage = FakeStorage()

    async with session_scope(factory) as session:
        service = _service(session, storage)
        user = await service.get_user(user_id)
        await service.set_image(user, "avatars", PNG)
        await service.remove_image(user, "banners")
        assert storage.deleted == []

    await wait_for_background_tasks()
    assert sorted(storage.deleted) == ["/uploads/avatars/velha.png", "/uploads/banners/velho.png"]
