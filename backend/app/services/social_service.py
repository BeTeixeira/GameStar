import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Literal

from app.domain.interfaces.follow_repository import AbstractFollowRepository
from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.interfaces.library_repository import AbstractLibraryRepository
from app.domain.interfaces.review_repository import AbstractReviewRepository, GameRatingSummary
from app.domain.interfaces.user_repository import AbstractUserRepository
from app.domain.models.friendship import FriendshipStatus
from app.domain.models.game import Game
from app.domain.models.user import User
from app.services.game_friends_service import accepted_friends, mutual_friend_counts
from app.services.profile_privacy import comment_audience

SocialScope = Literal["all", "friends"]


@dataclass
class PlayingNow:
    friend: User
    game: Game
    since: datetime
    rating: GameRatingSummary


@dataclass
class Trending:
    game: Game
    comment_count: int
    rating: GameRatingSummary


@dataclass
class Suggestion:
    kind: Literal["friend", "expert"]
    user: User
    mutual_count: int = 0
    shared_games: int = 0


class SocialService:
    """O que os amigos estão jogando, os jogos mais comentados e quem adicionar ou seguir."""

    def __init__(
        self,
        friendships: AbstractFriendshipRepository,
        library: AbstractLibraryRepository,
        reviews: AbstractReviewRepository,
        games: AbstractGameRepository,
        users: AbstractUserRepository,
        follows: AbstractFollowRepository,
    ) -> None:
        self._friendships = friendships
        self._library = library
        self._reviews = reviews
        self._games = games
        self._users = users
        self._follows = follows

    async def friends_playing(self, viewer_id: uuid.UUID, limit: int) -> list[PlayingNow]:
        """Um jogo por amigo: o que ele marcou como "Jogando" por último."""
        # amigos sempre veem a lista um do outro, mesmo com o perfil privado
        friends = {
            f.id: f for f in await accepted_friends(self._friendships, viewer_id) if f.is_active
        }
        entries = await self._library.latest_playing(list(friends), limit)
        ratings = await self._reviews.rating_summaries([e.game_id for e in entries])
        return [
            PlayingNow(
                friends[e.user_id],
                e.game,
                e.updated_at,
                ratings.get(e.game_id, GameRatingSummary()),
            )
            for e in entries
        ]

    async def trending(
        self, viewer: User, *, days: int, limit: int, scope: SocialScope
    ) -> list[Trending]:
        author_ids: list[uuid.UUID] | None = None
        if scope == "friends":
            author_ids = [f.id for f in await accepted_friends(self._friendships, viewer.id)]
        counts = await self._reviews.most_commented(
            datetime.now(UTC) - timedelta(days=days),
            limit=limit,
            audience=await comment_audience(self._friendships, viewer),
            author_ids=author_ids,
        )
        game_ids = [game_id for game_id, _ in counts]
        games = {g.id: g for g in await self._games.get_many(game_ids)}
        ratings = await self._reviews.rating_summaries(game_ids)
        return [
            Trending(games[game_id], total, ratings.get(game_id, GameRatingSummary()))
            for game_id, total in counts
            if game_id in games
        ]

    async def suggestions(self, viewer: User, limit: int) -> list[Suggestion]:
        """Amigos de amigos (mais amigos em comum primeiro) e depois especialistas."""
        if viewer.is_expert:
            return []
        people = await self._friends_of_friends(viewer.id)
        experts = await self._experts(viewer.id, limit)
        # com muita gente em comum, ainda sobra um terço da lista para os especialistas
        reserved = min(len(experts), limit // 3)
        people = people[: limit - reserved]
        return people + experts[: limit - len(people)]

    async def _friends_of_friends(self, viewer_id: uuid.UUID) -> list[Suggestion]:
        friend_ids = {f.id for f in await accepted_friends(self._friendships, viewer_id)}
        pending = await self._friendships.list_for_user(viewer_id, FriendshipStatus.pending)
        skip = friend_ids | {viewer_id} | {f.other_user(viewer_id).id for f in pending}
        counts = await mutual_friend_counts(self._friendships, friend_ids)
        candidates = await self._users.get_many([i for i in counts if i not in skip])
        # perfil privado não é sugerido: a contagem mostraria de quem a pessoa é amiga
        found = [
            Suggestion("friend", user, mutual_count=counts[user.id])
            for user in candidates
            if user.is_active and not user.is_expert and not user.hides_profile_content
        ]
        return sorted(found, key=lambda s: (-s.mutual_count, s.user.username))

    async def _experts(self, viewer_id: uuid.UUID, limit: int) -> list[Suggestion]:
        game_ids = [e.game_id for e in await self._library.list_by_user(viewer_id)]
        followed = [u.id for u in await self._follows.list_following(viewer_id)]
        found = await self._reviews.experts_by_games(game_ids, exclude=followed, limit=limit)
        users = {u.id: u for u in await self._users.get_many([i for i, _ in found])}
        return [
            Suggestion("expert", users[user_id], shared_games=total)
            for user_id, total in found
            if user_id in users
        ]
