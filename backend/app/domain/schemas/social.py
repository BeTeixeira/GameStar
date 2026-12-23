import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.domain.schemas.feed import FeedGameRating
from app.domain.schemas.friendship import FriendUser


class SocialGame(BaseModel):
    """Jogo resumido, para as seções sociais do app."""

    model_config = {"from_attributes": True}

    id: uuid.UUID
    title: str
    cover_image_url: str | None = None


class FriendPlaying(BaseModel):
    """Amigo com um jogo em "Jogando" (o mais recente dele) e desde quando."""

    friend: FriendUser
    game: SocialGame
    game_rating: FeedGameRating
    since: datetime


class TrendingGame(BaseModel):
    """Jogo com mais comentários no período. comment_count conta só o período."""

    game: SocialGame
    comment_count: int
    game_rating: FeedGameRating


class FriendSuggestion(BaseModel):
    """friend = amigo de amigo (Adicionar); expert = especialista que avaliou jogos
    da lista do usuário (Seguir)."""

    kind: Literal["friend", "expert"]
    user: FriendUser
    display_name: str | None = None
    mutual_count: int = 0
    shared_games: int = 0
