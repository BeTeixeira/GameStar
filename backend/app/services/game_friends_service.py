import uuid
from dataclasses import dataclass, field

from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.library_repository import AbstractLibraryRepository
from app.domain.interfaces.review_repository import AbstractReviewRepository
from app.domain.models.friendship import FriendshipStatus
from app.domain.models.library_entry import LibraryStatus
from app.domain.models.user import User

MAX_FRIENDS_SHOWN = 3
MAX_COMPLETED_SHOWN = 2


async def accepted_friends(
    friendships: AbstractFriendshipRepository, user_id: uuid.UUID
) -> list[User]:
    """Amigos (amizade aceita) do usuário, em qualquer direção do pedido."""
    rows = await friendships.list_for_user(user_id, FriendshipStatus.accepted)
    return [f.addressee if f.requester_id == user_id else f.requester for f in rows]


async def mutual_friend_counts(
    friendships: AbstractFriendshipRepository, friend_ids: set[uuid.UUID]
) -> dict[uuid.UUID, int]:
    """Para cada pessoa ligada a esses amigos, de quantos deles ela também é amiga."""
    counts: dict[uuid.UUID, int] = {}
    for requester, addressee in await friendships.accepted_pairs(friend_ids):
        for friend, other in ((requester, addressee), (addressee, requester)):
            if friend in friend_ids:
                counts[other] = counts.get(other, 0) + 1
    return counts


@dataclass
class GameFriendsResult:
    friends_total: int
    friend_count: int
    friend_average: float | None
    playing_now: int
    friends: list[User] = field(default_factory=list)
    completed_count: int = 0
    completed_by: list[User] = field(default_factory=list)
    statuses: dict[uuid.UUID, LibraryStatus] = field(default_factory=dict)
    ratings: dict[uuid.UUID, int] = field(default_factory=dict)


class GameFriendsService:
    """Resumo da aba "Amigos" da página do jogo: quem dos amigos comentou ou tem o jogo
    na lista, a média das notas deles e quantos estão jogando agora."""

    def __init__(
        self,
        friendships: AbstractFriendshipRepository,
        reviews: AbstractReviewRepository,
        library: AbstractLibraryRepository,
    ) -> None:
        self._friendships = friendships
        self._reviews = reviews
        self._library = library

    async def summary(
        self, viewer_id: uuid.UUID, game_id: uuid.UUID, limit: int = MAX_FRIENDS_SHOWN
    ) -> GameFriendsResult:
        friends = await accepted_friends(self._friendships, viewer_id)
        by_id = {f.id: f for f in friends}
        if not by_id:
            return GameFriendsResult(0, 0, None, 0)

        ratings = await self._reviews.ratings_by_users(game_id, list(by_id))
        entries = await self._library.list_for_game(game_id, list(by_id))
        # "Jogar depois" não é ter jogado: só conta se a pessoa também avaliou
        played = {e.user_id for e in entries if e.status != LibraryStatus.plan_to_play}
        involved = {user_id for user_id, _ in ratings} | played
        average = round(sum(r for _, r in ratings) / len(ratings), 2) if ratings else None
        playing = sum(1 for e in entries if e.status == LibraryStatus.playing)
        shown = [by_id[i] for i in by_id if i in involved][:limit]
        finished = {e.user_id for e in entries if e.status == LibraryStatus.completed}
        return GameFriendsResult(
            len(by_id),
            len(involved),
            average,
            playing,
            shown,
            completed_count=len(finished),
            completed_by=[by_id[i] for i in by_id if i in finished][:MAX_COMPLETED_SHOWN],
            statuses={e.user_id: e.status for e in entries},
            ratings=dict(ratings),
        )
