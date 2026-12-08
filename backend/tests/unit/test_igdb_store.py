"""Cliente HTTP do IGDB: token da Twitch só em memória e consultas (rede falsa)."""

import logging
from collections.abc import Callable

import httpx
import pytest

from app.domain.interfaces.igdb_store import IgdbUnavailableError
from app.infrastructure.igdb_store import API_URL, TOKEN_URL, IgdbStore

CLIENT_ID = "id-de-teste"
CLIENT_SECRET = "segredo-de-teste"
TOKEN_OK = {"access_token": "token-1", "expires_in": 5587808, "token_type": "bearer"}

Handler = Callable[[httpx.Request], httpx.Response]


class Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


def _store(handler: Handler, clock: Clock | None = None) -> IgdbStore:
    return IgdbStore(
        CLIENT_ID,
        CLIENT_SECRET,
        transport=httpx.MockTransport(handler),
        clock=clock or Clock(),
    )


class FakeTwitch:
    """Responde o login da Twitch e as consultas, guardando cada pedido."""

    def __init__(self, games: list[dict] | None = None, tokens: int = 1) -> None:
        self.games = games if games is not None else [{"id": 1942, "name": "The Witcher 3"}]
        self.requests: list[httpx.Request] = []
        self.token_count = 0
        self.reject_tokens: set[str] = set()

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if str(request.url) == TOKEN_URL:
            self.token_count += 1
            return httpx.Response(
                200, json={**TOKEN_OK, "access_token": f"token-{self.token_count}"}
            )
        token = request.headers["Authorization"].removeprefix("Bearer ")
        if token in self.reject_tokens:
            return httpx.Response(401, json={"message": "Authorization Failure"})
        return httpx.Response(200, json=self.games)

    @property
    def queries(self) -> list[httpx.Request]:
        return [r for r in self.requests if str(r.url) != TOKEN_URL]


async def test_token_goes_in_the_body_and_queries_carry_the_headers() -> None:
    twitch = FakeTwitch()
    game = await _store(twitch).get_game(1942)

    assert game == {"id": 1942, "name": "The Witcher 3"}
    token_request = twitch.requests[0]
    assert token_request.method == "POST"
    # o segredo vai no corpo do formulário, nunca no endereço (endereços aparecem em logs)
    assert CLIENT_SECRET not in str(token_request.url)
    body = token_request.content.decode()
    assert f"client_secret={CLIENT_SECRET}" in body
    assert "grant_type=client_credentials" in body

    query = twitch.queries[0]
    assert str(query.url) == f"{API_URL}/games"
    assert query.headers["Client-ID"] == CLIENT_ID
    assert query.headers["Authorization"] == "Bearer token-1"
    assert "where id = 1942;" in query.content.decode()


async def test_token_is_reused_until_it_is_about_to_expire() -> None:
    twitch, clock = FakeTwitch(), Clock()
    store = _store(twitch, clock)

    await store.get_game(1)
    await store.get_game(2)
    assert twitch.token_count == 1

    clock.now += TOKEN_OK["expires_in"] - 60  # falta 1 minuto: renova antes de vencer
    await store.get_game(3)
    assert twitch.token_count == 2
    assert twitch.queries[-1].headers["Authorization"] == "Bearer token-2"


async def test_rejected_token_is_renewed_once() -> None:
    twitch = FakeTwitch()
    twitch.reject_tokens = {"token-1"}
    game = await _store(twitch).get_game(1942)

    assert game is not None
    assert twitch.token_count == 2
    assert [r.headers["Authorization"] for r in twitch.queries] == [
        "Bearer token-1",
        "Bearer token-2",
    ]


async def test_token_rejected_twice_is_unavailable() -> None:
    twitch = FakeTwitch()
    twitch.reject_tokens = {"token-1", "token-2"}
    with pytest.raises(IgdbUnavailableError):
        await _store(twitch).get_game(1942)


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(429, json={"message": "Too Many Requests"}),
        httpx.Response(500, text="erro"),
        httpx.Response(200, text="isto não é json"),
        httpx.Response(200, json={"não": "é lista"}),
    ],
)
async def test_bad_answers_from_igdb_are_unavailable(response: httpx.Response) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if str(request.url) == TOKEN_URL:
            return httpx.Response(200, json=TOKEN_OK)
        return response

    with pytest.raises(IgdbUnavailableError):
        await _store(handler).get_game(1942)


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(400, json={"status": 400, "message": "invalid client secret"}),
        httpx.Response(200, json={"sem": "token"}),
    ],
)
async def test_failed_login_is_unavailable(response: httpx.Response) -> None:
    with pytest.raises(IgdbUnavailableError):
        await _store(lambda request: response).get_game(1942)


async def test_network_error_is_unavailable() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("sem rede", request=request)

    with pytest.raises(IgdbUnavailableError):
        await _store(handler).get_game(1942)


async def test_missing_game_is_none() -> None:
    assert await _store(FakeTwitch(games=[])).get_game(999999999) is None


async def test_game_by_slug_queries_the_slug() -> None:
    twitch = FakeTwitch()
    await _store(twitch).get_game_by_slug("the-witcher-3-wild-hunt")
    assert 'where slug = "the-witcher-3-wild-hunt";' in twitch.queries[0].content.decode()


async def test_search_cleans_the_text_and_keeps_only_full_games() -> None:
    twitch = FakeTwitch(games=[{"id": 1, "name": "Halo"}])
    found = await _store(twitch).search('  Halo";  fields *; \\ ', limit=10)

    assert found == [{"id": 1, "name": "Halo"}]
    body = twitch.queries[0].content.decode()
    # aspas e barras saem: o texto digitado não consegue mudar a consulta
    assert 'search "Halo; fields *;";' in body
    assert "where game_type = (0,4,8,9,10,11);" in body
    assert "limit 10;" in body


async def test_secret_and_token_never_reach_the_logs(caplog: pytest.LogCaptureFixture) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if str(request.url) == TOKEN_URL:
            return httpx.Response(200, json=TOKEN_OK)
        return httpx.Response(500, text=f"eco {request.headers['Authorization']}")

    with caplog.at_level(logging.DEBUG), pytest.raises(IgdbUnavailableError):
        await _store(handler).get_game(1942)
    assert caplog.records  # a falha é registrada...
    assert CLIENT_SECRET not in caplog.text  # ...sem o segredo
    assert "token-1" not in caplog.text  # ...e sem o token
