import html
import logging
import re
from datetime import UTC, date, datetime
from typing import Any

from app.domain.interfaces.game_repository import AbstractGameRepository
from app.domain.interfaces.steam_store import AbstractSteamStore, SteamUnavailableError
from app.domain.schemas.game import MAX_SCREENSHOTS
from app.domain.schemas.steam_import import GameDraft
from app.infrastructure.exceptions import BadRequestError, ConflictError, NotFoundError

logger = logging.getLogger(__name__)

STEAM_CDN = "https://shared.fastly.steamstatic.com/store_item_assets/"
STEAM_ITEM_FOUND = 1
STEAM_TYPE_GAME = 0
GENRE_MAX_LENGTH = 100
TITLE_MAX_LENGTH = 200

# /app/<número> cobre loja, agecheck e comunidade; o texto pode ser só o número
_APP_IN_LINK = re.compile(r"/app/(\d+)")
_ONLY_NUMBER = re.compile(r"\d+")
_TRADEMARKS = re.compile(r"[™®©]")


def parse_steam_app_id(value: str) -> int:
    text = value.strip()
    match = _APP_IN_LINK.search(text)
    number = match.group(1) if match else (text if _ONLY_NUMBER.fullmatch(text) else None)
    if not number or int(number) < 1:
        raise BadRequestError("Paste a Steam store link like store.steampowered.com/app/<id>.")
    return int(number)


def _clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def _join_genres(genres: list[dict[str, Any]]) -> str | None:
    joined: list[str] = []
    for genre in genres:
        name = (genre.get("description") or "").strip()
        if not name or len(", ".join([*joined, name])) > GENRE_MAX_LENGTH:
            continue
        joined.append(name)
    return ", ".join(joined) or None


def _cover_url(assets: dict[str, Any]) -> str | None:
    filename = assets.get("library_capsule") or assets.get("header")
    url_format = assets.get("asset_url_format")
    if not filename or not url_format:
        return None
    return STEAM_CDN + str(url_format).replace("${FILENAME}", str(filename))


def _release_date(release: dict[str, Any]) -> date | None:
    timestamp = release.get("steam_release_date")
    return datetime.fromtimestamp(timestamp, UTC).date() if timestamp else None


class SteamImportService:
    def __init__(self, store: AbstractSteamStore, games: AbstractGameRepository) -> None:
        self._store = store
        self._games = games

    async def import_draft(self, value: str) -> GameDraft:
        app_id = parse_steam_app_id(value)
        if await self._games.get_by_steam_app_id(app_id):
            raise ConflictError(f"Steam game {app_id} is already in the catalog.")
        try:
            item = await self._store.get_item(app_id)
            if not item or item.get("success") != STEAM_ITEM_FOUND:
                raise NotFoundError("Steam game", app_id)
            if item.get("type") != STEAM_TYPE_GAME:
                raise NotFoundError("Steam game", app_id)
            details = await self._store.get_details(app_id) or {}
        except SteamUnavailableError as exc:
            raise BadRequestError("Steam is unavailable right now. Try again later.") from exc

        title = _TRADEMARKS.sub("", item.get("name") or "").strip()[:TITLE_MAX_LENGTH]
        if not title:
            raise NotFoundError("Steam game", app_id)
        if await self._games.get_by_title(title):
            raise ConflictError(f"A game titled '{title}' is already in the catalog.")

        basic = item.get("basic_info") or {}
        developers = basic.get("developers") or []
        draft = GameDraft(
            steam_app_id=app_id,
            title=title,
            platforms=["steam"],
            genre=_join_genres(details.get("genres") or []),
            developer=(developers[0].get("name") or None) if developers else None,
            release_date=_release_date(item.get("release") or {}),
            description=_clean_text(basic.get("short_description") or "") or None,
            cover_image_url=_cover_url(item.get("assets") or {}),
            screenshots=[
                shot["path_full"].split("?")[0]
                for shot in (details.get("screenshots") or [])
                if shot.get("path_full")
            ][:MAX_SCREENSHOTS],
        )
        logger.info("Steam draft built: app_id=%s title=%s", app_id, title)
        return draft
