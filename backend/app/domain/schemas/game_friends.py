import uuid

from pydantic import BaseModel

from app.domain.schemas.user import ImageCrop


class GameFriend(BaseModel):
    model_config = {"from_attributes": True}

    id: uuid.UUID
    username: str
    display_name: str | None = None
    avatar_url: str | None = None
    avatar_crop: ImageCrop | None = None


class GameFriendsSummary(BaseModel):
    """Amigos do usuário logado que comentaram ou têm o jogo na lista.

    friends_total = total de amigos (0 = a pessoa ainda não tem amigos no app);
    friend_average na escala 1–10 da API; friends = até 3, para os avatares.
    """

    friends_total: int
    friend_count: int
    friend_average: float | None
    playing_now: int
    friends: list[GameFriend]
