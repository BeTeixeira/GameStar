import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.domain.schemas.user import ImageCrop


class FriendRequestCreate(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)


class FriendUser(BaseModel):
    id: uuid.UUID
    username: str
    avatar_url: str | None = None
    avatar_crop: ImageCrop | None = None


class FriendResponse(BaseModel):
    """Amizade aceita, vista pelo usuário logado."""

    friendship_id: uuid.UUID
    user: FriendUser
    since: datetime


class FriendRequestResponse(BaseModel):
    """Pedido pendente. incoming = recebido (pode aceitar); outgoing = enviado."""

    id: uuid.UUID
    direction: Literal["incoming", "outgoing"]
    user: FriendUser
    created_at: datetime
    # Só no pedido recebido: no enviado, revelaria os amigos de quem ainda não aceitou
    mutual_count: int | None = None


class FriendRequestResult(BaseModel):
    """Resultado de enviar um pedido: fica pending, ou accepted se o outro já tinha pedido."""

    id: uuid.UUID
    status: Literal["pending", "accepted"]
    user: FriendUser
