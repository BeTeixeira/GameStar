import random
import uuid
from dataclasses import dataclass, field
from typing import Literal

from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.interfaces.review_repository import (
    AbstractReviewRepository,
    GameRatingSummary,
    ReviewLikes,
)
from app.domain.models.game import Game
from app.domain.models.review import Review
from app.domain.models.user import User
from app.services.game_friends_service import accepted_friends
from app.services.profile_privacy import comment_audience

FEED_PAGE_SIZE = 10
# all = tudo; friends = só amigos; experts = só contas de especialista
FeedScope = Literal["all", "friends", "experts"]
# Convite para avaliar entra depois destes comentários da página (posição 1..10)
INVITE_AFTER = (5, 10)


@dataclass
class FeedEntry:
    review: Review | None = None
    game: Game | None = None
    review_count: int = 0
    rating: GameRatingSummary | None = None


@dataclass
class FeedResult:
    entries: list[FeedEntry]
    has_more: bool
    likes: ReviewLikes = field(default_factory=ReviewLikes)


def _game_id(entry: FeedEntry) -> uuid.UUID | None:
    """Jogo da tela: o do comentário ou o do convite para avaliar."""
    if entry.review is not None:
        return entry.review.game_id
    return entry.game.id if entry.game is not None else None


class FeedService:
    """Feed estilo Reels: comentários sorteados por uma semente que o app escolhe.

    Mesma semente = mesma ordem, então as páginas de uma sessão nunca se repetem.
    Quando a recomendação existir, ela substitui o sorteio aqui, na mesma rota.
    """

    def __init__(
        self,
        reviews: AbstractReviewRepository,
        games: AbstractGameRepository,
        friendships: AbstractFriendshipRepository,
    ) -> None:
        self._reviews = reviews
        self._games = games
        self._friendships = friendships

    async def get_page(
        self, viewer: User, *, seed: int, page: int, invites: bool, scope: FeedScope = "all"
    ) -> FeedResult:
        viewer_id = viewer.id
        # comentários escondidos (perfil privado) só aparecem para amigos e moderação
        audience = await comment_audience(self._friendships, viewer)
        author_ids: list[uuid.UUID] | None = None
        if scope == "friends":
            author_ids = [f.id for f in await accepted_friends(self._friendships, viewer_id)]
        ids = await self._reviews.list_feed_ids(
            viewer_id, audience, author_ids=author_ids, experts_only=scope == "experts"
        )
        random.Random(seed).shuffle(ids)
        start = page * FEED_PAGE_SIZE
        page_ids = ids[start : start + FEED_PAGE_SIZE]
        has_more = start + FEED_PAGE_SIZE < len(ids)

        by_id = {review.id: review for review in await self._reviews.get_many(page_ids)}
        reviews = [by_id[review_id] for review_id in page_ids if review_id in by_id]
        entries = [FeedEntry(review=review) for review in reviews]
        if invites and entries:
            entries = await self._with_invites(entries, viewer_id, seed, page, has_more)
        await self._attach_ratings(entries)
        likes = await self._reviews.like_stats(page_ids, viewer_id)
        return FeedResult(entries=entries, has_more=has_more, likes=likes)

    async def _attach_ratings(self, entries: list[FeedEntry]) -> None:
        """Nota do jogo de cada tela (a mesma da página do jogo)."""
        game_ids = [gid for entry in entries if (gid := _game_id(entry)) is not None]
        summaries = await self._reviews.rating_summaries(game_ids)
        for entry in entries:
            game_id = _game_id(entry)
            if game_id is not None:
                entry.rating = summaries.get(game_id, GameRatingSummary())

    async def _with_invites(
        self,
        entries: list[FeedEntry],
        viewer_id: uuid.UUID,
        seed: int,
        page: int,
        has_more: bool,
    ) -> list[FeedEntry]:
        candidates = await self._invite_candidates(viewer_id, seed)
        if not candidates:
            return entries
        slots = [position for position in INVITE_AFTER if position <= len(entries)]
        if not has_more and len(entries) not in slots:
            slots.append(len(entries))

        result: list[FeedEntry] = []
        for position, entry in enumerate(entries, start=1):
            result.append(entry)
            if position in slots:
                index = page * len(INVITE_AFTER) + slots.index(position)
                game, count = candidates[index % len(candidates)]
                result.append(FeedEntry(game=game, review_count=count))
        return result

    async def _invite_candidates(self, viewer_id: uuid.UUID, seed: int) -> list[tuple[Game, int]]:
        """Jogos sem nenhum comentário primeiro; cada grupo embaralhado com a semente."""
        games = await self._games.list_unreviewed(viewer_id)
        empty = [item for item in games if item[1] == 0]
        commented = [item for item in games if item[1] > 0]
        shuffler = random.Random(seed)
        shuffler.shuffle(empty)
        shuffler.shuffle(commented)
        return empty + commented
