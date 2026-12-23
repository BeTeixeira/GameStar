import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.models.game import Game
from app.domain.models.review import Review
from app.domain.schemas.game import GameCreate, GameUpdate
from app.infrastructure.repositories.search import LIKE_ESCAPE, contains_pattern


class GameRepository(AbstractGameRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, game_id: uuid.UUID) -> Game | None:
        result = await self._session.execute(select(Game).where(Game.id == game_id))
        return result.scalar_one_or_none()

    async def get_by_steam_app_id(self, app_id: int) -> Game | None:
        result = await self._session.execute(select(Game).where(Game.steam_app_id == app_id))
        return result.scalar_one_or_none()

    async def get_by_igdb_id(self, igdb_id: int) -> Game | None:
        result = await self._session.execute(select(Game).where(Game.igdb_id == igdb_id))
        return result.scalar_one_or_none()

    async def get_by_title(self, title: str) -> Game | None:
        result = await self._session.execute(
            select(Game).where(func.lower(Game.title) == title.strip().lower()).limit(1)
        )
        return result.scalar_one_or_none()

    async def get_many(self, game_ids: list[uuid.UUID]) -> list[Game]:
        if not game_ids:
            return []
        result = await self._session.execute(select(Game).where(Game.id.in_(game_ids)))
        return list(result.scalars().all())

    async def list_unreviewed(self, user_id: uuid.UUID) -> list[tuple[Game, int]]:
        reviewed = select(Review.game_id).where(Review.user_id == user_id)
        result = await self._session.execute(
            select(Game, func.count(Review.id))
            .outerjoin(Review, Review.game_id == Game.id)
            .where(Game.id.not_in(reviewed))
            .group_by(Game.id)
            .order_by(Game.id)
        )
        return [(game, count) for game, count in result.all()]

    async def list_all(self, *, skip: int = 0, limit: int = 20) -> list[Game]:
        result = await self._session.execute(
            select(Game).order_by(Game.title).offset(skip).limit(limit)
        )
        return list(result.scalars().all())

    async def search(self, query: str, *, skip: int = 0, limit: int = 20) -> list[Game]:
        pattern = contains_pattern(query)
        result = await self._session.execute(
            select(Game)
            .where(
                or_(
                    Game.title.ilike(pattern, escape=LIKE_ESCAPE),
                    Game.developer.ilike(pattern, escape=LIKE_ESCAPE),
                    Game.genre.ilike(pattern, escape=LIKE_ESCAPE),
                )
            )
            .order_by(Game.title)
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def create(self, data: GameCreate) -> Game:
        game = Game(**data.model_dump())
        self._session.add(game)
        await self._session.flush()
        await self._session.refresh(game)
        return game

    async def update(self, game: Game, data: GameUpdate) -> Game:
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(game, field, value)
        await self._session.flush()
        await self._session.refresh(game)
        return game

    async def delete(self, game: Game) -> None:
        await self._session.delete(game)
        await self._session.flush()
