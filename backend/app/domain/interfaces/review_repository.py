import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Literal

from app.domain.models.review import Review
from app.domain.schemas.review import ReviewCreate, ReviewUpdate


@dataclass
class GameRatingSummary:
    """Médias de nota (escala 1–10) de um jogo, separadas como na página do jogo."""

    user_average: float | None = None
    user_count: int = 0
    expert_average: float | None = None
    expert_count: int = 0


ReviewSort = Literal["recent", "useful"]


@dataclass
class ReviewLikes:
    """Curtidas de uma lista de comentários: total por comentário e quais o leitor curtiu."""

    counts: dict[uuid.UUID, int] = field(default_factory=dict)
    liked: set[uuid.UUID] = field(default_factory=set)


@dataclass(frozen=True)
class CommentAudience:
    """Quem está lendo uma lista de comentários (página do jogo, feed).

    Comentários de perfis privados com "esconder nos jogos" só aparecem para
    allowed_authors (o próprio leitor e os amigos dele) ou para quem modera (sees_all).
    O padrão (ninguém) é o visitante sem login."""

    sees_all: bool = False
    allowed_authors: frozenset[uuid.UUID] = frozenset()


class AbstractReviewRepository(ABC):
    @abstractmethod
    async def get_by_id(self, review_id: uuid.UUID) -> Review | None: ...

    @abstractmethod
    async def list_by_game(
        self,
        game_id: uuid.UUID,
        *,
        skip: int = 0,
        limit: int = 20,
        sort: ReviewSort = "recent",
        author_ids: list[uuid.UUID] | None = None,
        audience: CommentAudience | None = None,
    ) -> list[Review]:
        """recent = mais novos primeiro; useful = mais curtidos (empate: mais novos).
        author_ids limita aos comentários dessas pessoas (aba Amigos).
        audience esconde os comentários que o leitor não pode ver (None = sem filtro)."""

    @abstractmethod
    async def ratings_by_game(self, game_id: uuid.UUID) -> list[tuple[int, bool]]:
        """(nota, é especialista) de todas as avaliações do jogo, inclusive as escondidas."""

    @abstractmethod
    async def like_stats(
        self, review_ids: list[uuid.UUID], viewer_id: uuid.UUID | None
    ) -> ReviewLikes: ...

    @abstractmethod
    async def add_like(self, review_id: uuid.UUID, user_id: uuid.UUID) -> None:
        """Curtir de novo não duplica."""

    @abstractmethod
    async def remove_like(self, review_id: uuid.UUID, user_id: uuid.UUID) -> None: ...

    @abstractmethod
    async def ratings_by_users(
        self, game_id: uuid.UUID, user_ids: list[uuid.UUID]
    ) -> list[tuple[uuid.UUID, int]]:
        """(autor, nota) das avaliações dessas pessoas neste jogo."""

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
    async def list_feed_ids(
        self,
        exclude_user_id: uuid.UUID,
        audience: CommentAudience | None = None,
        *,
        author_ids: list[uuid.UUID] | None = None,
        experts_only: bool = False,
    ) -> list[uuid.UUID]:
        """Ids dos comentários com texto, de contas ativas e de outros usuários, por id.
        audience esconde os comentários que o leitor não pode ver (None = sem filtro).
        author_ids limita a essas pessoas; experts_only, a contas de especialista."""

    @abstractmethod
    async def most_commented(
        self,
        since: datetime,
        *,
        limit: int,
        audience: CommentAudience,
        author_ids: list[uuid.UUID] | None = None,
    ) -> list[tuple[uuid.UUID, int]]:
        """(jogo, comentários com texto desde `since`), do mais comentado para o menos."""

    @abstractmethod
    async def experts_by_games(
        self, game_ids: list[uuid.UUID], *, exclude: list[uuid.UUID], limit: int
    ) -> list[tuple[uuid.UUID, int]]:
        """(especialista ativo, quantos desses jogos avaliou), do maior para o menor."""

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
