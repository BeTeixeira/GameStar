"""Limite de tentativas no login e no cadastro (evita testar senhas sem parar)."""

import uuid

import pytest
from httpx import AsyncClient
from starlette.requests import Request

from app.core.config import settings
from app.core.rate_limit import (
    client_ip,
    login_email_limiter,
    login_limiter,
    register_limiter,
)
from tests.integration.helpers import API, PASSWORD, register_and_login


@pytest.fixture
def rate_limit_on(monkeypatch):
    monkeypatch.setattr(settings, "rate_limit_enabled", True)
    for limiter in (login_limiter, login_email_limiter, register_limiter):
        limiter.reset()
    yield
    for limiter in (login_limiter, login_email_limiter, register_limiter):
        limiter.reset()


async def _wrong_login(client: AsyncClient, email: str, ip: str | None = None):
    headers = {"CF-Connecting-IP": ip} if ip else {}
    return await client.post(
        f"{API}/auth/token", data={"username": email, "password": "errada123"}, headers=headers
    )


async def test_login_is_blocked_after_too_many_attempts(client: AsyncClient, rate_limit_on) -> None:
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for _ in range(login_limiter.max_calls):
        assert (await _wrong_login(client, email)).status_code == 401

    blocked = await _wrong_login(client, email)
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    assert "tentativas" in blocked.json()["detail"]


async def test_login_limit_is_per_email(client: AsyncClient, rate_limit_on) -> None:
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for _ in range(login_limiter.max_calls):
        await _wrong_login(client, email)

    # outra conta na mesma rede (ex.: testers no mesmo wifi) continua entrando
    username = f"outro_{uuid.uuid4().hex[:6]}"
    await client.post(
        f"{API}/users",
        json={"username": username, "email": f"{username}@example.com", "password": PASSWORD},
    )
    ok = await client.post(
        f"{API}/auth/token", data={"username": f"{username}@example.com", "password": PASSWORD}
    )
    assert ok.status_code == 200


async def test_login_email_is_case_insensitive_for_the_limit(
    client: AsyncClient, rate_limit_on
) -> None:
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for _ in range(login_limiter.max_calls):
        await _wrong_login(client, email)
    assert (await _wrong_login(client, email.upper())).status_code == 429


async def test_register_is_blocked_after_too_many_accounts(
    client: AsyncClient, rate_limit_on
) -> None:
    for _ in range(register_limiter.max_calls):
        await register_and_login(client)

    username = f"extra_{uuid.uuid4().hex[:6]}"
    blocked = await client.post(
        f"{API}/users",
        json={"username": username, "email": f"{username}@example.com", "password": PASSWORD},
    )
    assert blocked.status_code == 429


async def test_limits_are_off_when_disabled(client: AsyncClient) -> None:
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for _ in range(login_limiter.max_calls + 2):
        assert (await _wrong_login(client, email)).status_code == 401


# ── Trocar de IP não burla o limite (P6) ──────────────────


async def test_changing_ip_does_not_bypass_the_per_email_limit(
    client: AsyncClient, rate_limit_on
) -> None:
    """Quem chuta senhas trocando de IP a cada tentativa esbarra no limite por e-mail."""
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for attempt in range(login_email_limiter.max_calls):
        resp = await _wrong_login(client, email, ip=f"203.0.113.{attempt}")
        assert resp.status_code == 401, attempt

    blocked = await _wrong_login(client, email, ip="198.51.100.7")
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0


async def test_ip_limit_follows_the_cloudflare_header(client: AsyncClient, rate_limit_on) -> None:
    """O IP vem do CF-Connecting-IP (o Cloudflare na frente do Render sobrescreve)."""
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for _ in range(login_limiter.max_calls):
        await _wrong_login(client, email, ip="203.0.113.10")
    assert (await _wrong_login(client, email, ip="203.0.113.10")).status_code == 429
    # outro IP ainda tem tentativas (até o limite por e-mail)
    assert (await _wrong_login(client, email, ip="203.0.113.11")).status_code == 401


def _request(headers: dict[str, str], host: str = "10.0.0.1") -> Request:
    raw = [(k.lower().encode(), v.encode()) for k, v in headers.items()]
    return Request({"type": "http", "headers": raw, "client": (host, 1234)})


def test_client_ip_prefers_cloudflare_and_ignores_forwarded_for() -> None:
    assert client_ip(_request({"CF-Connecting-IP": " 203.0.113.5 "})) == "203.0.113.5"
    assert client_ip(_request({})) == "10.0.0.1"
    # X-Forwarded-For pode vir do próprio cliente: não é lido aqui
    assert client_ip(_request({"X-Forwarded-For": "1.2.3.4"})) == "10.0.0.1"


async def test_changing_x_forwarded_for_does_not_bypass_the_limit(
    client: AsyncClient, rate_limit_on
) -> None:
    """T4 da auditoria: o atacante manda um X-Forwarded-For diferente a cada tentativa."""
    email = f"alvo_{uuid.uuid4().hex[:6]}@example.com"
    for attempt in range(login_limiter.max_calls):
        resp = await client.post(
            f"{API}/auth/token",
            data={"username": email, "password": "errada123"},
            headers={"X-Forwarded-For": f"198.51.100.{attempt}"},
        )
        assert resp.status_code == 401, attempt

    blocked = await client.post(
        f"{API}/auth/token",
        data={"username": email, "password": "errada123"},
        headers={"X-Forwarded-For": "203.0.113.250"},
    )
    assert blocked.status_code == 429
