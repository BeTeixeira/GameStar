import uuid
import logging
from collections.abc import Awaitable, Callable

from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.interfaces.review_repository import (
    AbstractReviewRepository,
    ReviewLikes,
    ReviewSort,
)
from app.domain.models.review import Review
from app.domain.models.user import User
from app.domain.schemas.review import ReviewCreate, ReviewUpdate
from app.infrastructure.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.services.notification_service import NotificationService
from app.services.game_friends_service import accepted_friends
from app.services.profile_privacy import can_view_game_comment, comment_audience
from app.services.review_removal import ensure_can_remove, notify_review_removed

logger = logging.getLogger(__name__)

ModerationHook = Callable[[Review, User], Awaitable[None]]

_EXPERT_ONLY_FIELDS = ("title", "pros", "cons")


class ReviewService:
    def __init__(
        self,
        repository: AbstractReviewRepository,
        notifications: NotificationService,
        moderation_hook: ModerationHook | None = None,
        friendships: AbstractFriendshipRepository | None = None,
        games: AbstractGameRepository | None = None,
    ) -> None:
        self._repo = repository
        self._friendships = friendships
        self._games = games
        self._notifications = notifications
        self._moderation_hook = moderation_hook

    async def get_review(self, review_id: uuid.UUID) -> Review:
        review = await self._repo.get_by_id(review_id)
        if not review:
            raise NotFoundError("Review", review_id)
        return review

    async def list_by_game(
        self,
        game_id: uuid.UUID,
        *,
        skip: int = 0,
        limit: int = 20,
        sort: ReviewSort = "recent",
        friends_of: uuid.UUID | None = None,
        viewer: User | None = None,
    ) -> list[Review]:
        """friends_of: só comentários dos amigos dessa pessoa (aba Amigos da página do jogo).
        viewer: quem está lendo (None = visitante); some o que ele não pode ver."""
        author_ids = None
        audience = None
        if self._friendships is not None:
            if friends_of is not None:
                author_ids = [f.id for f in await accepted_friends(self._friendships, friends_of)]
                if not author_ids:
                    return []
            audience = await comment_audience(self._friendships, viewer)
        return await self._repo.list_by_game(
            game_id, skip=skip, limit=limit, sort=sort, author_ids=author_ids, audience=audience
        )

    async def get_visible_review(self, review_id: uuid.UUID, viewer: User | None) -> Review:
        """Link direto para um comentário: escondido = 404, como se não existisse."""
        review = await self.get_review(review_id)
        if self._friendships is not None and not await can_view_game_comment(
            self._friendships, review.user, viewer
        ):
            raise NotFoundError("Review", review_id)
        return review

    async def ratings_by_game(self, game_id: uuid.UUID) -> list[tuple[int, bool]]:
        """Todas as notas do jogo (escondidas também), sem dizer de quem são."""
        return await self._repo.ratings_by_game(game_id)

    async def like_stats(self, reviews: list[Review], viewer_id: uuid.UUID | None) -> ReviewLikes:
        return await self._repo.like_stats([r.id for r in reviews], viewer_id)

    async def like(self, review_id: uuid.UUID, user: User) -> None:
        review = await self.get_review(review_id)
        if review.user_id == user.id:
            raise BadRequestError("You cannot like your own review.")
        await self._repo.add_like(review_id, user.id)

    async def unlike(self, review_id: uuid.UUID, user: User) -> None:
        await self.get_review(review_id)
        await self._repo.remove_like(review_id, user.id)

    async def list_by_user(
        self, user_id: uuid.UUID, *, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        return await self._repo.list_by_user(user_id, skip=skip, limit=limit)

    @staticmethod
    def _ensure_not_muted(user: User) -> None:
        if user.is_muted:
            raise ForbiddenError("Your account is muted.")

    @staticmethod
    def _ensure_expert_fields_allowed(author: User, data: ReviewCreate | ReviewUpdate) -> None:
        if author.is_expert:
            return
        sent = data.model_dump(exclude_unset=True)
        if any(sent.get(field) is not None for field in _EXPERT_ONLY_FIELDS) or sent.get("pinned"):
            raise BadRequestError("Only expert accounts can use title, pros, cons or pinned.")

    async def create_review(self, author: User, data: ReviewCreate) -> Review:
        self._ensure_not_muted(author)
        self._ensure_expert_fields_allowed(author, data)
        # jogo apagado com a tela aberta: 404, e não "você já avaliou este jogo"
        if self._games is not None and await self._games.get_by_id(data.game_id) is None:
            raise NotFoundError("Game", data.game_id)
        if data.pinned:
            await self._repo.unpin_all(author.id)
        review = await self._repo.create(author.id, data)
        logger.info("Review created: id=%s user=%s game=%s", review.id, author.id, data.game_id)
        return review

    async def update_review(self, review_id: uuid.UUID, author: User, data: ReviewUpdate) -> Review:
        self._ensure_not_muted(author)
        review = await self.get_review(review_id)
        if review.user_id != author.id:
            raise ForbiddenError("You can only edit your own reviews.")
        self._ensure_expert_fields_allowed(author, data)
        if data.pinned:
            await self._repo.unpin_all(author.id)
        updated = await self._repo.update(review, data)
        logger.info("Review updated: id=%s", review_id)
        return updated

    async def delete_review(self, review_id: uuid.UUID, requester: User) -> None:
        """O autor apaga a própria avaliação; admin/moderador apaga qualquer uma (moderação)."""
        review = await self.get_review(review_id)
        is_author = review.user_id == requester.id
        if is_author:
            self._ensure_not_muted(requester)
        else:
            ensure_can_remove(requester, review)
        await self._repo.delete(review)
        logger.info("Review deleted: id=%s", review_id)
        if not is_author:
            await self._on_removed_by_moderation(review, requester)

    async def _on_removed_by_moderation(self, review: Review, moderator: User) -> None:
        if self._moderation_hook is not None:
            await self._moderation_hook(review, moderator)
            return
        await notify_review_removed(self._notifications, review)
