import uuid
from dataclasses import dataclass, field

from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.library_repository import AbstractLibraryRepository
from app.domain.interfaces.review_repository import AbstractReviewRepository
from app.domain.models.friendship import FriendshipStatus
from app.domain.models.library_entry import LibraryStatus
from app.domain.models.user import User

MAX_FRIENDS_SHOWN = 3


async def accepted_friends(
    friendships: AbstractFriendshipRepository, user_id: uuid.UUID
) -> list[User]:
    """Amigos (amizade aceita) do usuário, em qualquer direção do pedido."""
    rows = await friendships.list_for_user(user_id, FriendshipStatus.accepted)
    return [f.addressee if f.requester_id == user_id else f.requester for f in rows]


@dataclass
class GameFriendsResult:
    friends_total: int
    friend_count: int
    friend_average: float | None
    playing_now: int
    friends: list[User] = field(default_factory=list)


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

    async def summary(self, viewer_id: uuid.UUID, game_id: uuid.UUID) -> GameFriendsResult:
        friends = await accepted_friends(self._friendships, viewer_id)
        by_id = {f.id: f for f in friends}
        if not by_id:
            return GameFriendsResult(0, 0, None, 0)

        ratings = await self._reviews.ratings_by_users(game_id, list(by_id))
        entries = await self._library.list_for_game(game_id, list(by_id))
        involved = {user_id for user_id, _ in ratings} | {e.user_id for e in entries}
        average = round(sum(r for _, r in ratings) / len(ratings), 2) if ratings else None
        playing = sum(1 for e in entries if e.status == LibraryStatus.playing)
        shown = [by_id[i] for i in by_id if i in involved][:MAX_FRIENDS_SHOWN]
        return GameFriendsResult(len(by_id), len(involved), average, playing, shown)
