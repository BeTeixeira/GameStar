import uuid

from pydantic import BaseModel

from app.domain.models.library_entry import LibraryStatus
from app.domain.schemas.user import ImageCrop


class GameFriend(BaseModel):
    model_config = {"from_attributes": True}

    id: uuid.UUID
    username: str
    display_name: str | None = None
    avatar_url: str | None = None
    avatar_crop: ImageCrop | None = None
    status: LibraryStatus | None = None
    rating: int | None = None


class GameFriendsSummary(BaseModel):
    """Amigos do usuário logado que comentaram ou têm o jogo na lista.

    friends_total = total de amigos (0 = a pessoa ainda não tem amigos no app);
    friend_average na escala 1–10 da API; friends = os primeiros `limit`
    (3 para os avatares; mais na lista completa);
    completed_by = até 2 dos que zeraram (completed_count = quantos ao todo).
    """

    friends_total: int
    friend_count: int
    friend_average: float | None
    playing_now: int
    friends: list[GameFriend]
    completed_count: int = 0
    completed_by: list[GameFriend] = []
