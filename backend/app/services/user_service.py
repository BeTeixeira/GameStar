import logging
import uuid
from collections.abc import Awaitable, Callable

from app.core.security import hash_password_async, verify_password_async
from app.domain.interfaces.friendship_repository import AbstractFriendshipRepository
from app.domain.interfaces.user_repository import AbstractUserRepository
from app.domain.models.user import AccountType, User, UserRole
from app.domain.schemas.user import AccountTypeUpdate, UserCreate, UserUpdate
from app.infrastructure.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)
from app.infrastructure.storage import ImageKind, ImageStorage, default_image_storage
from app.services.profile_privacy import can_view_profile_content, hidden_profile_ids

logger = logging.getLogger(__name__)


class UserService:
    def __init__(
        self,
        repository: AbstractUserRepository,
        storage: ImageStorage | None = None,
        friendships: AbstractFriendshipRepository | None = None,
        defer: Callable[[Callable[[], Awaitable[None]]], None] | None = None,
    ) -> None:
        """defer: agenda tarefas para depois que a requisição gravar (apagar imagens)."""
        self._repo = repository
        self._storage = storage or default_image_storage()
        self._friendships = friendships
        self._defer = defer

    async def _delete_images_after_commit(self, *urls: str | None) -> None:
        """Apaga do armazenamento só depois de gravar: se o banco falhar, a conta não
        fica apontando para uma imagem que já não existe."""
        to_delete = [url for url in urls if url]
        if not to_delete:
            return

        async def delete_files() -> None:
            for url in to_delete:
                await self._storage.delete(url)

        if self._defer is None:
            await delete_files()  # scripts e testes de unidade: na hora
        else:
            self._defer(delete_files)

    async def get_user_or_none(self, user_id: uuid.UUID) -> User | None:
        return await self._repo.get_by_id(user_id)

    async def get_user(self, user_id: uuid.UUID) -> User:
        user = await self._repo.get_by_id(user_id)
        if not user:
            raise NotFoundError("User", user_id)
        return user

    async def list_users(
        self,
        *,
        query: str | None = None,
        account_filter: str | None = None,
        skip: int = 0,
        limit: int = 20,
    ) -> list[User]:
        cleaned = query.strip() if query else None
        return await self._repo.list_filtered(
            cleaned or None, account_filter, skip=skip, limit=limit
        )

    async def get_public_profile(self, viewer: User, user_id: uuid.UUID) -> User:
        """Perfil visível para `viewer`: conta inativa só aparece para quem modera."""
        user = await self.get_user(user_id)
        if not user.is_active and not viewer.can_moderate:
            raise NotFoundError("User", user_id)
        return user

    async def is_content_hidden(self, viewer: User, user: User) -> bool:
        """Perfil privado visto por quem não é amigo: bio e comentários do perfil escondidos."""
        if self._friendships is None:
            return False
        return not await can_view_profile_content(self._friendships, user, viewer)

    async def hidden_content_ids(self, viewer: User, users: list[User]) -> set[uuid.UUID]:
        """Dos perfis de uma lista, quais aparecem sem bio para `viewer`."""
        if self._friendships is None:
            return set()
        return await hidden_profile_ids(self._friendships, users, viewer)

    async def ensure_can_view_content(self, viewer: User | None, user_id: uuid.UUID) -> None:
        """Comentários do perfil: 403 se o perfil é privado e quem pede não é amigo."""
        user = await self.get_user(user_id)
        if self._friendships is not None and not await can_view_profile_content(
            self._friendships, user, viewer
        ):
            raise ForbiddenError("This profile is private.")

    async def _check_unique(self, user: User, data: UserUpdate) -> None:
        if data.email and data.email != user.email.lower():
            other = await self._repo.get_by_email(data.email)
            if other is not None and other.id != user.id:
                raise ConflictError(f"Email '{data.email}' is already registered.")
        if (
            data.username
            and data.username != user.username
            and await self._repo.get_by_username(data.username)
        ):
            raise ConflictError(f"Username '{data.username}' is already taken.")

    async def create_user(self, data: UserCreate) -> User:
        if await self._repo.get_by_email(data.email):
            raise ConflictError(f"Email '{data.email}' is already registered.")
        if await self._repo.get_by_username(data.username):
            raise ConflictError(f"Username '{data.username}' is already taken.")
        user = await self._repo.create(data)
        logger.info("User created: id=%s email=%s", user.id, user.email)
        return user

    @staticmethod
    def _check_expert_fields(user: User, data: UserUpdate) -> None:
        sent = data.model_fields_set
        if not user.is_expert and sent & {"company", "expertise_area"}:
            raise BadRequestError("Only expert accounts have company and expertise_area.")
        if user.is_expert and "expertise_area" in sent and data.expertise_area is None:
            raise BadRequestError("Expert accounts require an expertise_area.")

    async def update_user(
        self, user_id: uuid.UUID, data: UserUpdate, *, requester: User | None = None
    ) -> User:
        """requester = quem pede. O próprio dono precisa da senha atual para trocar o
        e-mail (celular desbloqueado ou token roubado não bastam); admin não precisa."""
        user = await self.get_user(user_id)
        if requester is not None and requester.id == user.id:
            await self._check_email_change_password(user, data)
        self._check_expert_fields(user, data)
        await self._check_unique(user, data)
        updated = await self._repo.update(user, data)
        logger.info("User updated: id=%s", user_id)
        return updated

    async def delete_user(self, user_id: uuid.UUID) -> None:
        user = await self.get_user(user_id)
        avatar, banner = user.avatar_url, user.banner_url
        await self._repo.delete(user)
        await self._delete_images_after_commit(avatar, banner)
        logger.info("User deleted: id=%s", user_id)

    # ── Ações de admin ─────────────────────────────────────

    async def set_active(self, admin: User, user_id: uuid.UUID, active: bool) -> User:
        if admin.id == user_id:
            raise BadRequestError("You cannot change the status of your own account.")
        user = await self.get_user(user_id)
        updated = await self._repo.set_field(user, "is_active", active)
        await self._repo.set_field(user, "deactivated_by_role", None if active else "admin")
        action = "activated" if active else "deactivated"
        logger.info("User %s: id=%s by admin=%s", action, user_id, admin.id)
        return updated

    async def set_role(self, user_id: uuid.UUID, role: UserRole) -> User:
        user = await self.get_user(user_id)
        if user.role == UserRole.admin:
            raise BadRequestError("The role of an administrator cannot be changed.")
        if user.is_expert:
            raise BadRequestError("Expert accounts cannot be moderators.")
        updated = await self._repo.set_field(user, "role", role)
        logger.info("Role changed: id=%s -> %s", user_id, role.value)
        return updated

    async def set_account_type(self, user_id: uuid.UUID, data: AccountTypeUpdate) -> User:
        """Torna a conta especialista (com área) ou volta para normal (limpa área e empresa)."""
        user = await self.get_user(user_id)
        if data.account_type == AccountType.especialista and user.can_moderate:
            raise BadRequestError("Moderators and administrators cannot be expert accounts.")
        await self._repo.set_field(user, "account_type", data.account_type)
        await self._repo.set_field(user, "expertise_area", data.expertise_area)
        if data.account_type == AccountType.normal:
            await self._repo.set_field(user, "company", None)
        logger.info("Account type: id=%s -> %s", user_id, data.account_type.value)
        return user

    async def delete_by_admin(self, admin: User, user_id: uuid.UUID) -> None:
        if admin.id == user_id:
            raise BadRequestError("Use the profile screen to delete your own account.")
        await self.delete_user(user_id)

    # ── Conta do próprio usuário (/users/me) ──────────────

    @staticmethod
    async def _check_email_change_password(user: User, data: UserUpdate) -> None:
        if not data.email or data.email == user.email.lower():
            return
        if not data.current_password:
            raise BadRequestError("Current password is required to change the email.")
        if not await verify_password_async(data.current_password, user.hashed_password):
            raise BadRequestError("Current password is incorrect.")

    async def change_password(self, user: User, current: str, new: str) -> User:
        """Troca a senha e aumenta a versão da sessão: os outros aparelhos saem."""
        if not await verify_password_async(current, user.hashed_password):
            raise BadRequestError("Current password is incorrect.")
        if await verify_password_async(new, user.hashed_password):
            raise BadRequestError("New password must be different from the current one.")
        await self._repo.set_password(user, await hash_password_async(new))
        updated = await self._repo.set_field(user, "token_version", user.token_version + 1)
        logger.info("Password changed: id=%s", user.id)
        return updated

    async def delete_own_account(self, user: User, password: str) -> None:
        if not await verify_password_async(password, user.hashed_password):
            raise BadRequestError("Password is incorrect.")
        await self.delete_user(user.id)

    async def set_image(self, user: User, kind: ImageKind, data: bytes) -> User:
        """Troca a foto (avatars) ou o fundo (banners); apaga o arquivo anterior.
        O enquadramento da imagem antiga não serve para a nova: volta ao padrão."""
        url = await self._storage.save(kind, data)
        field = "avatar_url" if kind == "avatars" else "banner_url"
        old = getattr(user, field)
        await self._repo.set_field(user, _crop_field(kind), None)
        updated = await self._repo.set_field(user, field, url)
        await self._delete_images_after_commit(old)
        return updated

    async def remove_image(self, user: User, kind: ImageKind) -> User:
        field = "avatar_url" if kind == "avatars" else "banner_url"
        old = getattr(user, field)
        await self._repo.set_field(user, _crop_field(kind), None)
        updated = await self._repo.set_field(user, field, None)
        await self._delete_images_after_commit(old)
        return updated


def _crop_field(kind: ImageKind) -> str:
    return "avatar_crop" if kind == "avatars" else "banner_crop"
