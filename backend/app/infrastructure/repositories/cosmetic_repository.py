import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.interfaces.cosmetic_repository import AbstractCosmeticRepository
from app.domain.models.user_cosmetic import UserCosmetic


class CosmeticRepository(AbstractCosmeticRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_by_user(self, user_id: uuid.UUID) -> list[UserCosmetic]:
        result = await self._session.execute(
            select(UserCosmetic)
            .where(UserCosmetic.user_id == user_id)
            .order_by(UserCosmetic.redeemed_at, UserCosmetic.kind, UserCosmetic.item_id)
        )
        return list(result.scalars().all())

    async def create(self, user_id: uuid.UUID, kind: str, item_id: str) -> UserCosmetic:
        item = UserCosmetic(user_id=user_id, kind=kind, item_id=item_id)
        self._session.add(item)
        await self._session.flush()
        await self._session.refresh(item)
        return item
