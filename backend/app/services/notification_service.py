import logging
import uuid
from collections.abc import Awaitable, Callable
from typing import cast

from sqlalchemy import String

from app.core.config import settings
from app.domain.interfaces.notification_repository import AbstractNotificationRepository
from app.domain.models.notification import Notification, NotificationType
from app.infrastructure.exceptions import NotFoundError
from app.infrastructure.push import PushSender

logger = logging.getLogger(__name__)

TITLE_MAX = cast(String, Notification.__table__.c.title.type).length or 120
BODY_MAX = cast(String, Notification.__table__.c.body.type).length or 300


def _clip(text: str, limit: int) -> str:
    return text if len(text) <= limit else text[: limit - 1] + "…"


Task = Callable[[], Awaitable[None]]


class NotificationService:
    """Guarda avisos no app e, se possível, também envia push. Push nunca quebra a ação.

    defer: agenda o envio para depois que a requisição gravar (sem segurar a resposta).
    clean_dead_tokens: apaga tokens de aparelhos desinstalados numa sessão própria
    (a da requisição já terminou quando o push sai). Sem eles, envia na hora (scripts).
    """

    def __init__(
        self,
        repository: AbstractNotificationRepository,
        push_sender: PushSender,
        *,
        defer: Callable[[Task], None] | None = None,
        clean_dead_tokens: Callable[[list[str]], Awaitable[None]] | None = None,
    ) -> None:
        self._repo = repository
        self._push = push_sender
        self._defer = defer
        self._clean_dead_tokens = clean_dead_tokens

    async def notify(
        self,
        user_id: uuid.UUID,
        type: NotificationType,
        title: str,
        body: str,
        route: str | None = None,
    ) -> None:
        data = {"route": route} if route else None
        # cabe nas colunas (Azure SQL recusa texto maior que o String(n))
        title = _clip(title, TITLE_MAX)
        body = _clip(body, BODY_MAX)
        await self._repo.create(user_id, type, title, body, data)
        if not settings.push_enabled:
            return
        tokens = await self._repo.list_tokens(user_id)
        if not tokens:
            return
        if self._defer is None:
            dead_tokens = await self._push.send(tokens, title, body, data or {})
            await self._repo.delete_tokens(dead_tokens)
            return

        async def send_push() -> None:
            dead = await self._push.send(tokens, title, body, data or {})
            if dead and self._clean_dead_tokens is not None:
                await self._clean_dead_tokens(dead)

        self._defer(send_push)

    async def list_for_user(
        self, user_id: uuid.UUID, *, skip: int = 0, limit: int = 20
    ) -> list[Notification]:
        return await self._repo.list_for_user(user_id, skip=skip, limit=limit)

    async def unread_count(self, user_id: uuid.UUID) -> int:
        return await self._repo.unread_count(user_id)

    async def mark_read(self, user_id: uuid.UUID, notification_id: uuid.UUID) -> None:
        if not await self._repo.mark_read(user_id, notification_id):
            raise NotFoundError("Notification", notification_id)

    async def mark_all_read(self, user_id: uuid.UUID) -> None:
        await self._repo.mark_all_read(user_id)

    async def register_token(self, user_id: uuid.UUID, token: str, platform: str) -> None:
        await self._repo.upsert_token(user_id, token, platform)

    async def remove_token(self, user_id: uuid.UUID, token: str) -> None:
        await self._repo.delete_token(user_id, token)
