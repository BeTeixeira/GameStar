import html
import logging
import re
import uuid
from datetime import UTC, date, datetime
from typing import Any

from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.interfaces.igdb_store import (
    FULL_GAME_TYPES,
    AbstractIgdbStore,
    IgdbUnavailableError,
)
from app.domain.interfaces.steam_store import AbstractSteamStore, SteamUnavailableError
from app.domain.schemas.game import MAX_SCREENSHOTS, GameUpdate
from app.domain.schemas.igdb_import import (
    SEARCH_TEXT_MAX_LENGTH,
    IgdbGameDraft,
    IgdbPlatforms,
    IgdbSearchResult,
)
from app.infrastructure.exceptions import BadRequestError, ConflictError, NotFoundError
from app.services.igdb_categories import classify
from app.services.igdb_platforms import platforms_from_igdb

logger = logging.getLogger(__name__)

IMAGES = "https://images.igdb.com/igdb/image/upload"
STEAM_SOURCE = 1  # external_game_source do IGDB para a Steam
SEARCH_LIMIT = 10
SEARCH_MIN_LENGTH = 2
GENRE_MAX_LENGTH = 100
TITLE_MAX_LENGTH = 200

# Gêneros do IGDB → nomes que o campo "Gênero" (texto antigo, da Steam) já usa
_GENRES = {
    "Shooter": "Ação",
    "Fighting": "Ação",
    "Platform": "Ação",
    "Hack and slash/Beat 'em up": "Ação",
    "Arcade": "Ação",
    "Adventure": "Aventura",
    "Point-and-click": "Aventura",
    "Visual Novel": "Aventura",
    "Role-playing (RPG)": "RPG",
    "Strategy": "Estratégia",
    "Real Time Strategy (RTS)": "Estratégia",
    "Turn-based strategy (TBS)": "Estratégia",
    "Tactical": "Estratégia",
    "MOBA": "Estratégia",
    "Simulator": "Simulação",
    "Racing": "Corrida",
    "Sport": "Esportes",
    "Indie": "Indie",
    "Puzzle": "Casual",
    "Quiz/Trivia": "Casual",
    "Card & Board Game": "Casual",
    "Pinball": "Casual",
    "Music": "Casual",
}

# igdb.com/games/<slug>; o texto também pode ser só o número do jogo
_SLUG_IN_LINK = re.compile(r"igdb\.com/games/([a-z0-9-]+)")
_ONLY_NUMBER = re.compile(r"\d+")
_TRADEMARKS = re.compile(r"[™®©]")


def parse_igdb_reference(value: str) -> int | str:
    """Número do jogo (int) ou nome do link (slug, str)."""
    text = value.strip()
    match = _SLUG_IN_LINK.search(text.lower())
    if match:
        return match.group(1)
    if _ONLY_NUMBER.fullmatch(text) and int(text) >= 1:
        return int(text)
    raise BadRequestError("Paste an IGDB link like igdb.com/games/<name> or the game number.")


def _clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def _image(image: Any, size: str) -> str | None:
    image_id = image.get("image_id") if isinstance(image, dict) else None
    return f"{IMAGES}/t_{size}/{image_id}.jpg" if image_id else None


def _date(timestamp: Any) -> date | None:
    return datetime.fromtimestamp(timestamp, UTC).date() if timestamp else None


def _genre(game: dict[str, Any]) -> str | None:
    names: list[str] = []
    for genre in game.get("genres") or []:
        name = _GENRES.get(genre.get("name", ""))
        if name and name not in names and len(", ".join([*names, name])) <= GENRE_MAX_LENGTH:
            names.append(name)
    return ", ".join(names) or None


def _developer(game: dict[str, Any]) -> str | None:
    for involved in game.get("involved_companies") or []:
        company = involved.get("company") or {}
        if involved.get("developer") and company.get("name"):
            return str(company["name"])
    return None


def _steam_app_id(game: dict[str, Any]) -> int | None:
    for external in game.get("external_games") or []:
        uid = str(external.get("uid") or "")
        if external.get("external_game_source") == STEAM_SOURCE and _ONLY_NUMBER.fullmatch(uid):
            return int(uid)
    return None


class IgdbImportService:
    """Busca e importação do IGDB para o formulário do admin. Nunca salva: devolve o
    rascunho. store=None quando as chaves não estão configuradas no servidor."""

    def __init__(
        self,
        store: AbstractIgdbStore | None,
        games: AbstractGameRepository,
        steam: AbstractSteamStore,
    ) -> None:
        self._store = store
        self._games = games
        self._steam = steam

    def _configured_store(self) -> AbstractIgdbStore:
        if self._store is None:
            raise BadRequestError("IGDB import is not configured.")
        return self._store

    async def search(self, text: str) -> list[IgdbSearchResult]:
        store = self._configured_store()
        query = re.sub(r"\s+", " ", text).strip()[:SEARCH_TEXT_MAX_LENGTH]
        if len(query) < SEARCH_MIN_LENGTH:
            raise BadRequestError("Type at least 2 letters to search.")
        try:
            found = await store.search(query, SEARCH_LIMIT)
        except IgdbUnavailableError as exc:
            raise BadRequestError("IGDB is unavailable right now. Try again later.") from exc
        results: list[IgdbSearchResult] = []
        for game in found:
            if not game.get("id") or not game.get("name"):
                continue
            released = _date(game.get("first_release_date"))
            platforms = [
                str(p["abbreviation"])
                for p in game.get("platforms") or []
                if isinstance(p, dict) and p.get("abbreviation")
            ]
            results.append(
                IgdbSearchResult(
                    igdb_id=int(game["id"]),
                    title=_TRADEMARKS.sub("", str(game["name"])).strip(),
                    year=released.year if released else None,
                    cover_image_url=_image(game.get("cover"), "cover_small_2x"),
                    platforms=platforms,
                )
            )
        return results

    async def import_draft(self, value: str) -> IgdbGameDraft:
        store = self._configured_store()
        reference = parse_igdb_reference(value)
        if isinstance(reference, int):
            await self._ensure_igdb_id_free(reference)
        try:
            if isinstance(reference, int):
                game = await store.get_game(reference)
            else:
                game = await store.get_game_by_slug(reference)
        except IgdbUnavailableError as exc:
            raise BadRequestError("IGDB is unavailable right now. Try again later.") from exc
        if not game or not game.get("id"):
            raise NotFoundError("IGDB game", reference)
        igdb_id = int(game["id"])
        if isinstance(reference, str):
            await self._ensure_igdb_id_free(igdb_id)
        if game.get("game_type", 0) not in FULL_GAME_TYPES:
            raise BadRequestError(f"IGDB item {igdb_id} is not a full game (DLC, bundle, mod...).")

        title = _TRADEMARKS.sub("", str(game.get("name") or "")).strip()[:TITLE_MAX_LENGTH]
        if not title:
            raise NotFoundError("IGDB game", reference)
        steam_app_id = _steam_app_id(game)
        if steam_app_id and await self._games.get_by_steam_app_id(steam_app_id):
            raise ConflictError(f"Steam game {steam_app_id} is already in the catalog.")
        if await self._games.get_by_title(title):
            raise ConflictError(f"A game titled '{title}' is already in the catalog.")

        description = await self._portuguese_summary(steam_app_id)
        in_english = description is None
        if in_english:
            description = _clean_text(str(game.get("summary") or "")) or None
        category, styles = classify(game)
        draft = IgdbGameDraft(
            igdb_id=igdb_id,
            steam_app_id=steam_app_id,
            title=title,
            genre=_genre(game),
            category=category,
            styles=styles,
            platforms=platforms_from_igdb(game),
            developer=_developer(game),
            release_date=_date(game.get("first_release_date")),
            description=description,
            description_in_english=in_english and description is not None,
            cover_image_url=_image(game.get("cover"), "cover_big_2x"),
            screenshots=[
                url for shot in game.get("screenshots") or [] if (url := _image(shot, "1080p"))
            ][:MAX_SCREENSHOTS],
        )
        logger.info("IGDB draft built: igdb_id=%s title=%s", igdb_id, title)
        return draft

    async def platforms_for(self, game_id: uuid.UUID, *, save: bool) -> IgdbPlatforms:
        """Plataformas de um jogo que já está no catálogo, pelo número dele no IGDB.
        save=False só mostra (simulação do script de preenchimento)."""
        game = await self._games.get_by_id(game_id)
        if not game:
            raise NotFoundError("Game", game_id)
        if not game.igdb_id:
            raise BadRequestError("Game is not linked to IGDB.")
        store = self._configured_store()
        try:
            found = await store.get_game(game.igdb_id)
        except IgdbUnavailableError as exc:
            raise BadRequestError("IGDB is unavailable right now. Try again later.") from exc
        if not found:
            raise NotFoundError("IGDB game", game.igdb_id)
        platforms = platforms_from_igdb(found)
        if save:
            await self._games.update(game, GameUpdate.model_validate({"platforms": platforms}))
        return IgdbPlatforms(platforms=platforms, saved=save)

    async def _ensure_igdb_id_free(self, igdb_id: int) -> None:
        if await self._games.get_by_igdb_id(igdb_id):
            raise ConflictError(f"IGDB game {igdb_id} is already in the catalog.")

    async def _portuguese_summary(self, steam_app_id: int | None) -> str | None:
        """Sinopse em português pela Steam, quando o jogo também está lá."""
        if not steam_app_id:
            return None
        try:
            item = await self._steam.get_item(steam_app_id)
        except SteamUnavailableError:
            logger.warning("Steam summary unavailable for IGDB draft: app_id=%s", steam_app_id)
            return None
        basic = (item or {}).get("basic_info") or {}
        return _clean_text(str(basic.get("short_description") or "")) or None
