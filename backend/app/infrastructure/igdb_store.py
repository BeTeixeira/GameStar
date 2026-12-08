import asyncio
import logging
import re
import time
from collections.abc import Callable
from typing import Any

import httpx

from app.domain.interfaces.igdb_store import AbstractIgdbStore, IgdbUnavailableError

logger = logging.getLogger(__name__)

TOKEN_URL = "https://id.twitch.tv/oauth2/token"
API_URL = "https://api.igdb.com/v4"
TIMEOUT_SECONDS = 10
# Renova o token um pouco antes de vencer, para não falhar no meio de uma importação
TOKEN_MARGIN_SECONDS = 300
SEARCH_TEXT_MAX_LENGTH = 100

# Tipos de jogo completos (game_types do IGDB): jogo principal 0, expansão independente 4,
# remake 8, remaster 9, versão expandida 10 e port 11. Ficam de fora DLC, pacote, mod,
# episódio, temporada, fork e atualização.
FULL_GAME_TYPES = (0, 4, 8, 9, 10, 11)

SEARCH_FIELDS = "name, first_release_date, cover.image_id, platforms.abbreviation, game_type"
GAME_FIELDS = (
    "name, slug, summary, first_release_date, game_type, genres.name,"
    " involved_companies.developer, involved_companies.company.name, cover.image_id,"
    " screenshots.image_id, external_games.uid, external_games.external_game_source,"
    " themes.name, game_modes.name, player_perspectives.name"
)

_SLUG = re.compile(r"[a-z0-9-]+")


def _search_text(text: str) -> str:
    # Aspas e barras sairiam do texto de busca e mudariam a consulta
    cleaned = re.sub(r'["\\]', "", text)
    return re.sub(r"\s+", " ", cleaned).strip()[:SEARCH_TEXT_MAX_LENGTH]


class IgdbStore(AbstractIgdbStore):
    """Lê o IGDB com o login da Twitch (client credentials). Só busca e devolve.

    O token fica só em memória: se a API reiniciar, pede outro. Falhas de rede, de login,
    limite de consultas (429) e respostas inválidas viram IgdbUnavailableError.
    """

    def __init__(
        self,
        client_id: str,
        client_secret: str,
        transport: httpx.AsyncBaseTransport | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._client_id = client_id
        self._client_secret = client_secret
        self._transport = transport
        self._clock = clock
        self._token: str | None = None
        self._token_expires_at = 0.0
        self._token_lock = asyncio.Lock()

    async def _get_token(self, http: httpx.AsyncClient, *, renew: bool = False) -> str:
        async with self._token_lock:
            fresh = self._token and self._clock() < self._token_expires_at - TOKEN_MARGIN_SECONDS
            if self._token and fresh and not renew:
                return self._token
            # Segredo no corpo do formulário, não no endereço (endereços aparecem em logs)
            response = await http.post(
                TOKEN_URL,
                data={
                    "client_id": self._client_id,
                    "client_secret": self._client_secret,
                    "grant_type": "client_credentials",
                },
            )
            response.raise_for_status()
            data = response.json()
            self._token = str(data["access_token"])
            self._token_expires_at = self._clock() + float(data["expires_in"])
            return self._token

    async def _query(self, endpoint: str, body: str) -> list[dict[str, Any]]:
        try:
            async with httpx.AsyncClient(
                timeout=TIMEOUT_SECONDS, transport=self._transport
            ) as http:
                token = await self._get_token(http)
                response = await self._post(http, endpoint, body, token)
                if response.status_code == httpx.codes.UNAUTHORIZED:
                    # Token recusado antes da hora (revogado): pede outro e tenta uma vez
                    token = await self._get_token(http, renew=True)
                    response = await self._post(http, endpoint, body, token)
                response.raise_for_status()
                data = response.json()
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            # Só o tipo do erro: a mensagem poderia trazer cabeçalhos ou o corpo do login
            logger.warning(
                "IGDB request failed: endpoint=%s error=%s", endpoint, type(exc).__name__
            )
            raise IgdbUnavailableError() from exc
        if not isinstance(data, list):
            logger.warning("IGDB answered an unexpected format: endpoint=%s", endpoint)
            raise IgdbUnavailableError()
        return [item for item in data if isinstance(item, dict)]

    async def _post(
        self, http: httpx.AsyncClient, endpoint: str, body: str, token: str
    ) -> httpx.Response:
        return await http.post(
            f"{API_URL}/{endpoint}",
            content=body,
            headers={
                "Client-ID": self._client_id,
                "Authorization": f"Bearer {token}",
                "Accept": "application/json",
            },
        )

    async def search(
        self, text: str, limit: int, *, detailed: bool = False
    ) -> list[dict[str, Any]]:
        types = ",".join(str(t) for t in FULL_GAME_TYPES)
        fields = GAME_FIELDS if detailed else SEARCH_FIELDS
        body = (
            f'search "{_search_text(text)}"; fields {fields};'
            f" where game_type = ({types}); limit {limit};"
        )
        return await self._query("games", body)

    async def get_game(self, igdb_id: int) -> dict[str, Any] | None:
        games = await self._query("games", f"fields {GAME_FIELDS}; where id = {int(igdb_id)};")
        return games[0] if games else None

    async def get_game_by_slug(self, slug: str) -> dict[str, Any] | None:
        if not _SLUG.fullmatch(slug):
            return None
        games = await self._query("games", f'fields {GAME_FIELDS}; where slug = "{slug}";')
        return games[0] if games else None
