import uuid
from typing import Literal

from pydantic import BaseModel

from app.domain.schemas.review import ReviewResponse


class FeedInviteGame(BaseModel):
    """Jogo que o usuário ainda não avaliou, oferecido no feed para receber uma nota."""

    id: uuid.UUID
    title: str
    cover_image_url: str | None
    review_count: int


class FeedGameRating(BaseModel):
    """Nota do jogo (escala 1–10): usuários e especialistas separados, como na página do jogo."""

    model_config = {"from_attributes": True}

    user_average: float | None = None
    user_count: int = 0
    expert_average: float | None = None
    expert_count: int = 0


class FeedItem(BaseModel):
    kind: Literal["review", "invite"]
    review: ReviewResponse | None = None
    game: FeedInviteGame | None = None
    game_rating: FeedGameRating | None = None


class FeedPage(BaseModel):
    items: list[FeedItem]
    has_more: bool
