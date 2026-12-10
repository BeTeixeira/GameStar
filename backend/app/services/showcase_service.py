import logging
import uuid

from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.interfaces.library_repository import AbstractLibraryRepository
from app.domain.interfaces.user_repository import AbstractUserRepository
from app.domain.models.library_entry import LibraryEntry
from app.domain.models.user import User
from app.infrastructure.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.services.profile_privacy import can_view_profile_content

logger = logging.getLogger(__name__)


class ShowcaseService:
    """Vitrine do perfil: jogos em destaque e as listas de jogos vistas por outros."""

    def __init__(
        self,
        users: AbstractUserRepository,
        games: AbstractGameRepository,
        library: AbstractLibraryRepository,
        friendships: AbstractFriendshipRepository,
    ) -> None:
        self._users = users
        self._games = games
        self._library = library
        self._friendships = friendships

    async def set_featured(self, user: User, game_ids: list[uuid.UUID]) -> User:
        """Troca os jogos em destaque (a ordem da lista é a ordem no perfil)."""
        if len(game_ids) != len(set(game_ids)):
            raise BadRequestError("The same game cannot be featured twice.")
        for game_id in game_ids:
            if not await self._games.get_by_id(game_id):
                raise NotFoundError("Game", game_id)
        value = [str(game_id) for game_id in game_ids] or None
        updated = await self._users.set_field(user, "featured_game_ids", value)
        logger.info("Featured games updated: user=%s count=%d", user.id, len(game_ids))
        return updated

    async def library_of(self, viewer: User, owner_id: uuid.UUID) -> list[LibraryEntry]:
        """Listas de outra pessoa; 403 se ela escondeu as listas e quem pede não é amigo."""
        owner = await self._users.get_by_id(owner_id)
        if not owner:
            raise NotFoundError("User", owner_id)
        if owner.hides_library and not await can_view_profile_content(
            self._friendships, owner, viewer
        ):
            raise ForbiddenError("This user's lists are private.")
        return await self._library.list_by_user(owner_id)
