import uuid
from datetime import datetime

from sqlalchemy import ColumnElement, and_, func, not_, or_, select, true
from sqlalchemy import delete as sql_delete
from sqlalchemy import update as sql_update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.domain.interfaces.review_repository import (
    AbstractReviewRepository,
    CommentAudience,
    GameRatingSummary,
    ReviewLikes,
    ReviewSort,
)
from app.domain.models.game import Game
from app.domain.models.review import Review
from app.domain.models.review_like import ReviewLike
from app.domain.models.user import AccountType, User
from app.domain.schemas.review import ReviewCreate, ReviewUpdate
from app.infrastructure.exceptions import ConflictError
from app.infrastructure.repositories.search import LIKE_ESCAPE, contains_pattern

_WITH_USER = selectinload(Review.user)
_WITH_GAME = selectinload(Review.game)


def _visible_to(audience: CommentAudience) -> ColumnElement[bool]:
    """Condição SQL (com join em User) dos comentários que `audience` pode ver."""
    if audience.sees_all:
        return true()
    hidden_author = and_(
        User.private_profile == true(),
        User.hide_game_comments == true(),
        User.account_type != AccountType.especialista,
    )
    if not audience.allowed_authors:
        return not_(hidden_author)
    return or_(not_(hidden_author), Review.user_id.in_(audience.allowed_authors))


# Comentário que conta como publicado: com texto e de uma conta ativa (com join em User)
_PUBLISHED = (
    User.is_active == true(),
    Review.body.is_not(None),
    func.length(func.trim(Review.body)) > 0,
)


class ReviewRepository(AbstractReviewRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, review_id: uuid.UUID) -> Review | None:
        result = await self._session.execute(
            select(Review).options(_WITH_USER, _WITH_GAME).where(Review.id == review_id)
        )
        return result.scalar_one_or_none()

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
        statement = select(Review).options(_WITH_USER, _WITH_GAME).where(Review.game_id == game_id)
        if author_ids is not None:
            statement = statement.where(Review.user_id.in_(author_ids))
        if audience is not None and not audience.sees_all:
            statement = statement.join(User, Review.user_id == User.id).where(_visible_to(audience))
        if sort == "useful":
            likes = (
                select(ReviewLike.review_id, func.count(ReviewLike.id).label("total"))
                .group_by(ReviewLike.review_id)
                .subquery()
            )
            statement = statement.outerjoin(likes, likes.c.review_id == Review.id).order_by(
                func.coalesce(likes.c.total, 0).desc(), Review.created_at.desc()
            )
        else:
            statement = statement.order_by(Review.created_at.desc())
        result = await self._session.execute(statement.offset(skip).limit(limit))
        return list(result.scalars().all())

    async def like_stats(
        self, review_ids: list[uuid.UUID], viewer_id: uuid.UUID | None
    ) -> ReviewLikes:
        if not review_ids:
            return ReviewLikes()
        counts = await self._session.execute(
            select(ReviewLike.review_id, func.count(ReviewLike.id))
            .where(ReviewLike.review_id.in_(review_ids))
            .group_by(ReviewLike.review_id)
        )
        stats = ReviewLikes(counts={review_id: total for review_id, total in counts.all()})
        if viewer_id is not None:
            mine = await self._session.execute(
                select(ReviewLike.review_id).where(
                    ReviewLike.review_id.in_(review_ids), ReviewLike.user_id == viewer_id
                )
            )
            stats.liked = set(mine.scalars().all())
        return stats

    async def add_like(self, review_id: uuid.UUID, user_id: uuid.UUID) -> None:
        existing = await self._session.execute(
            select(ReviewLike.id).where(
                ReviewLike.review_id == review_id, ReviewLike.user_id == user_id
            )
        )
        if existing.scalar_one_or_none() is not None:
            return
        try:
            async with self._session.begin_nested():
                self._session.add(ReviewLike(review_id=review_id, user_id=user_id))
        except IntegrityError:
            # dois toques ao mesmo tempo: a outra requisição já gravou a curtida
            return

    async def remove_like(self, review_id: uuid.UUID, user_id: uuid.UUID) -> None:
        await self._session.execute(
            sql_delete(ReviewLike).where(
                ReviewLike.review_id == review_id, ReviewLike.user_id == user_id
            )
        )
        await self._session.flush()

    async def ratings_by_users(
        self, game_id: uuid.UUID, user_ids: list[uuid.UUID]
    ) -> list[tuple[uuid.UUID, int]]:
        if not user_ids:
            return []
        result = await self._session.execute(
            select(Review.user_id, Review.rating).where(
                Review.game_id == game_id, Review.user_id.in_(user_ids)
            )
        )
        return [(user_id, rating) for user_id, rating in result.all()]

    async def list_by_user(
        self, user_id: uuid.UUID, *, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        result = await self._session.execute(
            select(Review)
            .options(_WITH_USER, _WITH_GAME)
            .where(Review.user_id == user_id)
            .order_by(Review.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def list_recent(
        self, query: str | None, *, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        statement = (
            select(Review)
            .join(User, Review.user_id == User.id)
            .join(Game, Review.game_id == Game.id)
            .options(_WITH_USER, _WITH_GAME)
        )
        if query:
            pattern = contains_pattern(query)
            statement = statement.where(
                or_(
                    Review.body.ilike(pattern, escape=LIKE_ESCAPE),
                    User.username.ilike(pattern, escape=LIKE_ESCAPE),
                    User.display_name.ilike(pattern, escape=LIKE_ESCAPE),
                    Game.title.ilike(pattern, escape=LIKE_ESCAPE),
                )
            )
        result = await self._session.execute(
            statement.order_by(Review.created_at.desc()).offset(skip).limit(limit)
        )
        return list(result.scalars().all())

    async def list_feed_ids(
        self,
        exclude_user_id: uuid.UUID,
        audience: CommentAudience | None = None,
        *,
        author_ids: list[uuid.UUID] | None = None,
        experts_only: bool = False,
    ) -> list[uuid.UUID]:
        statement = (
            select(Review.id)
            .join(User, Review.user_id == User.id)
            .where(
                Review.user_id != exclude_user_id,
                *_PUBLISHED,
            )
            .order_by(Review.id)
        )
        if audience is not None:
            statement = statement.where(_visible_to(audience))
        if author_ids is not None:
            statement = statement.where(Review.user_id.in_(author_ids))
        if experts_only:
            statement = statement.where(User.account_type == AccountType.especialista)
        result = await self._session.execute(statement)
        return list(result.scalars().all())

    async def most_commented(
        self,
        since: datetime,
        *,
        limit: int,
        audience: CommentAudience,
        author_ids: list[uuid.UUID] | None = None,
    ) -> list[tuple[uuid.UUID, int]]:
        total = func.count(Review.id)
        statement = (
            select(Review.game_id, total)
            .join(User, Review.user_id == User.id)
            .where(Review.created_at >= since, *_PUBLISHED, _visible_to(audience))
            .group_by(Review.game_id)
            .order_by(total.desc(), func.max(Review.created_at).desc(), Review.game_id)
            .limit(limit)
        )
        if author_ids is not None:
            statement = statement.where(Review.user_id.in_(author_ids))
        result = await self._session.execute(statement)
        return [(game_id, count) for game_id, count in result.all()]

    async def experts_by_games(
        self, game_ids: list[uuid.UUID], *, exclude: list[uuid.UUID], limit: int
    ) -> list[tuple[uuid.UUID, int]]:
        if not game_ids:
            return []
        total = func.count(Review.id)
        result = await self._session.execute(
            select(Review.user_id, total)
            .join(User, Review.user_id == User.id)
            .where(
                Review.game_id.in_(game_ids),
                Review.user_id.not_in(exclude),
                User.is_active == true(),
                User.account_type == AccountType.especialista,
            )
            .group_by(Review.user_id)
            .order_by(total.desc(), Review.user_id)
            .limit(limit)
        )
        return [(user_id, count) for user_id, count in result.all()]

    async def ratings_by_game(self, game_id: uuid.UUID) -> list[tuple[int, bool]]:
        result = await self._session.execute(
            select(Review.rating, User.account_type == AccountType.especialista)
            .join(User, Review.user_id == User.id)
            .where(Review.game_id == game_id)
        )
        return [(rating, bool(is_expert)) for rating, is_expert in result.all()]

    async def get_many(self, review_ids: list[uuid.UUID]) -> list[Review]:
        if not review_ids:
            return []
        result = await self._session.execute(
            select(Review).options(_WITH_USER, _WITH_GAME).where(Review.id.in_(review_ids))
        )
        return list(result.scalars().all())

    async def rating_summaries(
        self, game_ids: list[uuid.UUID]
    ) -> dict[uuid.UUID, GameRatingSummary]:
        if not game_ids:
            return {}
        is_expert = User.account_type == AccountType.especialista
        result = await self._session.execute(
            select(Review.game_id, is_expert, func.avg(Review.rating), func.count(Review.id))
            .join(User, Review.user_id == User.id)
            .where(Review.game_id.in_(set(game_ids)))
            .group_by(Review.game_id, is_expert)
        )
        summaries: dict[uuid.UUID, GameRatingSummary] = {}
        for game_id, expert, average, count in result.all():
            summary = summaries.setdefault(game_id, GameRatingSummary())
            if expert:
                summary.expert_average, summary.expert_count = round(float(average), 2), count
            else:
                summary.user_average, summary.user_count = round(float(average), 2), count
        return summaries

    async def create(self, user_id: uuid.UUID, data: ReviewCreate) -> Review:
        review = Review(
            user_id=user_id,
            game_id=data.game_id,
            rating=data.rating,
            body=data.body,
            title=data.title,
            pros=data.pros,
            cons=data.cons,
            pinned=data.pinned,
            is_spoiler=data.is_spoiler,
        )
        self._session.add(review)
        try:
            await self._session.flush()
        except IntegrityError as exc:
            # uq_user_game_review: o usuário já avaliou este jogo (use PATCH para editar)
            raise ConflictError("You have already reviewed this game.") from exc
        result = await self._session.execute(
            select(Review).options(_WITH_USER, _WITH_GAME).where(Review.id == review.id)
        )
        return result.scalar_one()

    async def update(self, review: Review, data: ReviewUpdate) -> Review:
        for field, value in data.model_dump(exclude_unset=True).items():
            if field in ("pinned", "is_spoiler") and value is None:
                continue
            setattr(review, field, value)
        await self._session.flush()
        result = await self._session.execute(
            select(Review).options(_WITH_USER, _WITH_GAME).where(Review.id == review.id)
        )
        return result.scalar_one()

    async def unpin_all(self, user_id: uuid.UUID) -> None:
        await self._session.execute(
            sql_update(Review)
            .where(Review.user_id == user_id, Review.pinned == true())
            .values(pinned=False)
            .execution_options(synchronize_session="fetch")
        )

    async def delete(self, review: Review) -> None:
        await self._session.delete(review)
        await self._session.flush()
