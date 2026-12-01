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


class FeedItem(BaseModel):
    kind: Literal["review", "invite"]
    review: ReviewResponse | None = None
    game: FeedInviteGame | None = None


class FeedPage(BaseModel):
    items: list[FeedItem]
    has_more: bool
