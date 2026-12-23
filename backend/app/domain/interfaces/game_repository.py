import uuid
from abc import ABC, abstractmethod

from app.domain.models.game import Game
from app.domain.schemas.game import GameCreate, GameUpdate


class AbstractGameRepository(ABC):
    @abstractmethod
    async def get_by_id(self, game_id: uuid.UUID) -> Game | None: ...

    @abstractmethod
    async def get_by_steam_app_id(self, app_id: int) -> Game | None: ...

    @abstractmethod
    async def get_by_igdb_id(self, igdb_id: int) -> Game | None: ...

    @abstractmethod
    async def get_by_title(self, title: str) -> Game | None:
        """Jogo com esse título, sem diferenciar maiúsculas."""

    @abstractmethod
    async def get_many(self, game_ids: list[uuid.UUID]) -> list[Game]:
        """Vários jogos numa consulta só (a ordem não é garantida)."""

    @abstractmethod
    async def list_unreviewed(self, user_id: uuid.UUID) -> list[tuple[Game, int]]:
        """Jogos que o usuário ainda não avaliou, com o número de comentários de cada um."""

    @abstractmethod
    async def list_all(self, *, skip: int = 0, limit: int = 20) -> list[Game]: ...

    @abstractmethod
    async def create(self, data: GameCreate) -> Game: ...

    @abstractmethod
    async def update(self, game: Game, data: GameUpdate) -> Game: ...

    @abstractmethod
    async def search(self, query: str, *, skip: int = 0, limit: int = 20) -> list[Game]: ...

    @abstractmethod
    async def delete(self, game: Game) -> None: ...
