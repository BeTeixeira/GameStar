import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.domain.models.review import Review
from app.domain.schemas.review import ReviewCreate, ReviewUpdate


@dataclass
class GameRatingSummary:
    """Médias de nota (escala 1–10) de um jogo, separadas como na página do jogo."""

    user_average: float | None = None
    user_count: int = 0
    expert_average: float | None = None
    expert_count: int = 0


class AbstractReviewRepository(ABC):
    @abstractmethod
    async def get_by_id(self, review_id: uuid.UUID) -> Review | None: ...

    @abstractmethod
    async def list_by_game(
        self, game_id: uuid.UUID, *, skip: int = 0, limit: int = 20
    ) -> list[Review]: ...

    @abstractmethod
    async def list_by_user(
        self, user_id: uuid.UUID, *, skip: int = 0, limit: int = 20
    ) -> list[Review]: ...

    @abstractmethod
    async def list_recent(
        self, query: str | None, *, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        """Comentários mais novos primeiro, filtrados por texto, autor ou jogo."""

    @abstractmethod
    async def list_feed_ids(self, exclude_user_id: uuid.UUID) -> list[uuid.UUID]:
        """Ids dos comentários com texto, de contas ativas e de outros usuários, por id."""

    @abstractmethod
    async def get_many(self, review_ids: list[uuid.UUID]) -> list[Review]:
        """Comentários com autor e jogo carregados (a ordem não é garantida)."""

    @abstractmethod
    async def rating_summaries(
        self, game_ids: list[uuid.UUID]
    ) -> dict[uuid.UUID, GameRatingSummary]:
        """Nota dos usuários e dos especialistas de cada jogo pedido."""

    @abstractmethod
    async def create(self, user_id: uuid.UUID, data: ReviewCreate) -> Review: ...

    @abstractmethod
    async def update(self, review: Review, data: ReviewUpdate) -> Review: ...

    @abstractmethod
    async def unpin_all(self, user_id: uuid.UUID) -> None: ...

    @abstractmethod
    async def delete(self, review: Review) -> None: ...
