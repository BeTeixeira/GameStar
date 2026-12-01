import json
import logging
from typing import Any

import httpx

from app.domain.interfaces.steam_store import AbstractSteamStore, SteamUnavailableError

logger = logging.getLogger(__name__)

GET_ITEMS_URL = "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/"
APP_DETAILS_URL = "https://store.steampowered.com/api/appdetails"
TIMEOUT_SECONDS = 10


class SteamStore(AbstractSteamStore):
    """Lê a loja pública da Steam (sem chave). Falhas viram SteamUnavailableError."""

    def __init__(self, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._transport = transport

    async def _get_json(self, url: str, params: dict[str, str]) -> Any:
        try:
            async with httpx.AsyncClient(
                timeout=TIMEOUT_SECONDS,
                transport=self._transport,
                headers={"User-Agent": "Mozilla/5.0 (GameStar catalog import)"},
            ) as http:
                response = await http.get(url, params=params)
                response.raise_for_status()
                return response.json()
        except (httpx.HTTPError, ValueError) as exc:
            logger.warning("Steam request failed: %s", url, exc_info=True)
            raise SteamUnavailableError() from exc

    async def get_item(self, app_id: int) -> dict[str, Any] | None:
        query = {
            "ids": [{"appid": app_id}],
            "context": {"language": "brazilian", "country_code": "BR"},
            "data_request": {
                "include_assets": True,
                "include_basic_info": True,
                "include_release": True,
            },
        }
        data = await self._get_json(GET_ITEMS_URL, {"input_json": json.dumps(query)})
        items = (data or {}).get("response", {}).get("store_items") or []
        return items[0] if items else None

    async def get_details(self, app_id: int) -> dict[str, Any] | None:
        data = await self._get_json(
            APP_DETAILS_URL, {"appids": str(app_id), "cc": "br", "l": "brazilian"}
        )
        entry = (data or {}).get(str(app_id)) or {}
        return entry.get("data") if entry.get("success") else None
