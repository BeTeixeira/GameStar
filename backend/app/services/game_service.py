import logging
import uuid

from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.models.game import Game
from app.domain.schemas.game import GameCreate, GameUpdate
from app.infrastructure.exceptions import ConflictError, NotFoundError

logger = logging.getLogger(__name__)


class GameService:
    def __init__(self, repository: AbstractGameRepository) -> None:
        self._repo = repository

    async def get_game(self, game_id: uuid.UUID) -> Game:
        game = await self._repo.get_by_id(game_id)
        if not game:
            raise NotFoundError("Game", game_id)
        return game

    async def list_games(self, *, skip: int = 0, limit: int = 20) -> list[Game]:
        return await self._repo.list_all(skip=skip, limit=limit)

    async def search_games(self, query: str, *, skip: int = 0, limit: int = 20) -> list[Game]:
        return await self._repo.search(query, skip=skip, limit=limit)

    async def create_game(self, data: GameCreate) -> Game:
        await self._ensure_steam_id_free(data.steam_app_id)
        await self._ensure_igdb_id_free(data.igdb_id)
        game = await self._repo.create(data)
        logger.info("Game created: id=%s title=%s", game.id, game.title)
        return game

    async def update_game(self, game_id: uuid.UUID, data: GameUpdate) -> Game:
        game = await self.get_game(game_id)
        await self._ensure_steam_id_free(data.steam_app_id, game_id)
        await self._ensure_igdb_id_free(data.igdb_id, game_id)
        updated = await self._repo.update(game, data)
        logger.info("Game updated: id=%s", game_id)
        return updated

    async def _ensure_steam_id_free(
        self, app_id: int | None, game_id: uuid.UUID | None = None
    ) -> None:
        if app_id is None:
            return
        existing = await self._repo.get_by_steam_app_id(app_id)
        if existing and existing.id != game_id:
            raise ConflictError(f"Steam game {app_id} is already in the catalog.")

    async def _ensure_igdb_id_free(
        self, igdb_id: int | None, game_id: uuid.UUID | None = None
    ) -> None:
        if igdb_id is None:
            return
        existing = await self._repo.get_by_igdb_id(igdb_id)
        if existing and existing.id != game_id:
            raise ConflictError(f"IGDB game {igdb_id} is already in the catalog.")

    async def delete_game(self, game_id: uuid.UUID) -> None:
        game = await self.get_game(game_id)
        await self._repo.delete(game)
        logger.info("Game deleted: id=%s", game_id)
