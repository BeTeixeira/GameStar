import uuid
from abc import ABC, abstractmethod

from app.domain.models.user_cosmetic import UserCosmetic


class AbstractCosmeticRepository(ABC):
    @abstractmethod
    async def list_by_user(self, user_id: uuid.UUID) -> list[UserCosmetic]: ...

    @abstractmethod
    async def create(self, user_id: uuid.UUID, kind: str, item_id: str) -> UserCosmetic: ...
