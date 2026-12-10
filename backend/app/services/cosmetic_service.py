import logging
import uuid
from dataclasses import dataclass

from app.domain.cosmetic_catalog import CATALOG, COMBOS, CosmeticKind
from app.domain.interfaces.cosmetic_repository import AbstractCosmeticRepository
from app.domain.interfaces.user_repository import AbstractUserRepository
from app.domain.models.user import User
from app.domain.models.user_cosmetic import UserCosmetic
from app.infrastructure.exceptions import BadRequestError, ConflictError, NotFoundError

logger = logging.getLogger(__name__)

# Campo do usuário onde fica o item equipado de cada tipo (combo não é equipado: são as peças)
EQUIPPED_FIELDS: dict[CosmeticKind, str] = {
    "theme": "theme_id",
    "border": "border_id",
    "name": "name_style_id",
}


@dataclass(frozen=True)
class Equipped:
    theme_id: str | None
    border_id: str | None
    name_style_id: str | None


@dataclass(frozen=True)
class CosmeticCollection:
    owned: list[UserCosmetic]
    equipped: Equipped


def _equipped_of(user: User) -> Equipped:
    return Equipped(user.theme_id, user.border_id, user.name_style_id)


def _is_kind(kind: str) -> CosmeticKind:
    if kind not in CATALOG:
        raise NotFoundError("Cosmetic kind", kind)
    return kind


class CosmeticService:
    """Personalização do perfil. Na fase de testes todo resgate é gratuito;
    itens "free" já são de todo mundo e não precisam de resgate."""

    def __init__(
        self, repository: AbstractCosmeticRepository, user_repository: AbstractUserRepository
    ) -> None:
        self._repo = repository
        self._users = user_repository

    async def _user(self, user_id: uuid.UUID) -> User:
        user = await self._users.get_by_id(user_id)
        if not user:
            raise NotFoundError("User", user_id)
        return user

    async def get_collection(self, user_id: uuid.UUID) -> CosmeticCollection:
        user = await self._user(user_id)
        return CosmeticCollection(await self._repo.list_by_user(user_id), _equipped_of(user))

    async def redeem(self, user_id: uuid.UUID, kind: str, item_id: str) -> CosmeticCollection:
        checked = _is_kind(kind)
        tier = CATALOG[checked].get(item_id)
        if tier is None:
            raise NotFoundError("Cosmetic", item_id)
        if tier == "free":
            raise ConflictError("Free items are already owned.")
        owned = {(item.kind, item.item_id) for item in await self._repo.list_by_user(user_id)}
        if (checked, item_id) in owned:
            raise ConflictError("Item already redeemed.")

        await self._repo.create(user_id, checked, item_id)
        if checked == "combo":
            # o combo dá a borda e o estilo de nome (as peças que a pessoa já tem ficam como estão)
            border_id, name_id = COMBOS[item_id]
            parts: tuple[tuple[CosmeticKind, str], ...] = (("border", border_id), ("name", name_id))
            for part_kind, part_id in parts:
                if (part_kind, part_id) not in owned and CATALOG[part_kind][part_id] != "free":
                    await self._repo.create(user_id, part_kind, part_id)
        logger.info("Cosmetic redeemed: user=%s %s=%s", user_id, checked, item_id)
        return await self.get_collection(user_id)

    async def set_equipped(self, user_id: uuid.UUID, chosen: Equipped) -> CosmeticCollection:
        """Troca o que está equipado; None volta ao padrão do app."""
        user = await self._user(user_id)
        owned = {(item.kind, item.item_id) for item in await self._repo.list_by_user(user_id)}
        for kind, field in EQUIPPED_FIELDS.items():
            item_id: str | None = getattr(chosen, field)
            if item_id is None:
                continue
            tier = CATALOG[kind].get(item_id)
            if tier is None:
                raise BadRequestError(f"Unknown {kind}: {item_id}")
            if tier != "free" and (kind, item_id) not in owned:
                raise BadRequestError(f"{kind.capitalize()} not redeemed: {item_id}")
        for field in EQUIPPED_FIELDS.values():
            user = await self._users.set_field(user, field, getattr(chosen, field))
        return CosmeticCollection(await self._repo.list_by_user(user_id), _equipped_of(user))
