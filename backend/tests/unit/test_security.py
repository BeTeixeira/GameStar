"""Tokens de login (JWT) e senhas (bcrypt).

Os dois primeiros tokens abaixo foram gerados pela biblioteca antiga (python-jose),
com SECRET_KEY=test (a mesma da suíte) e validade até 2100. Depois da troca para o
PyJWT eles precisam continuar valendo: senão todo mundo seria deslogado no deploy.
"""

import asyncio
import time
from datetime import UTC, datetime, timedelta

import pytest

from app.core.config import settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    hash_password_async,
    verify_password,
    verify_password_async,
)

USER_ID = "0b5e2a9c-4a3b-4f43-9a2a-5d2f1c0e7b11"
JOSE_TOKEN_WITHOUT_VERSION = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwYjVlMmE5Yy00YTNiLTRmNDMtOWEyYS01ZDJmMWMw"
    "ZTdiMTEiLCJyb2xlIjoidXNlciIsImV4cCI6NDEwMjQ0NDgwMH0.7q0gqYH606Krx2tWbcFqaqdt8R7iAyVXA2FUEJfX6EY"
)
JOSE_TOKEN_WITH_VERSION = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwYjVlMmE5Yy00YTNiLTRmNDMtOWEyYS01ZDJmMWMw"
    "ZTdiMTEiLCJyb2xlIjoidXNlciIsImV4cCI6NDEwMjQ0NDgwMCwidmVyIjozfQ.MBifBefJ2PiovnmQSW8MQ7AlCBy6AX8QzeRGnTTZwKc"
)


@pytest.fixture(autouse=True)
def _suite_secret(monkeypatch) -> None:
    monkeypatch.setattr(settings, "secret_key", "test")


# ── Tokens ────────────────────────────────────────────────


def test_tokens_issued_by_the_old_library_still_decode() -> None:
    old = decode_access_token(JOSE_TOKEN_WITHOUT_VERSION)
    assert old["sub"] == USER_ID and "ver" not in old
    assert decode_access_token(JOSE_TOKEN_WITH_VERSION)["ver"] == 3


def test_new_token_round_trip() -> None:
    payload = decode_access_token(create_access_token(USER_ID, role="admin", version=2))
    assert payload["sub"] == USER_ID and payload["role"] == "admin" and payload["ver"] == 2


def test_tampered_token_is_rejected() -> None:
    header, body, signature = create_access_token(USER_ID).split(".")
    with pytest.raises(ValueError):
        decode_access_token(f"{header}.{body}.{signature[::-1]}")


def test_token_signed_with_another_key_is_rejected(monkeypatch) -> None:
    token = create_access_token(USER_ID)
    monkeypatch.setattr(settings, "secret_key", "outra-chave")
    with pytest.raises(ValueError):
        decode_access_token(token)


def test_expired_token_is_rejected(monkeypatch) -> None:
    monkeypatch.setattr(settings, "access_token_expire_minutes", -1)
    with pytest.raises(ValueError):
        decode_access_token(create_access_token(USER_ID))


def test_unsigned_token_is_rejected() -> None:
    # alg "none": token sem assinatura nunca pode valer
    unsigned = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJ4In0."
    with pytest.raises(ValueError):
        decode_access_token(unsigned)


def test_garbage_is_rejected() -> None:
    with pytest.raises(ValueError):
        decode_access_token("isto-nao-e-um-token")


# ── Senhas ────────────────────────────────────────────────


async def test_async_password_helpers_match_the_sync_ones() -> None:
    hashed = await hash_password_async("Senha12345")
    assert verify_password("Senha12345", hashed)
    assert await verify_password_async("Senha12345", hash_password("Senha12345"))
    assert not await verify_password_async("errada", hashed)


async def test_password_check_does_not_freeze_the_api() -> None:
    """O bcrypt leva ~0,2 s de propósito. Rodando fora do caminho principal, as outras
    requisições continuam sendo atendidas enquanto ele calcula."""
    hashed = hash_password("Senha12345")
    ticks = 0
    done = False

    async def other_requests() -> None:
        nonlocal ticks
        while not done:
            ticks += 1
            await asyncio.sleep(0.005)

    ticker = asyncio.create_task(other_requests())
    started = time.perf_counter()
    for _ in range(3):
        assert await verify_password_async("Senha12345", hashed)
    elapsed = time.perf_counter() - started
    done = True
    await ticker

    # se travasse, quase nenhum "tick" aconteceria durante as 3 verificações
    assert ticks >= elapsed / 0.005 / 4


def test_expiry_is_in_the_future() -> None:
    payload = decode_access_token(create_access_token(USER_ID))
    expires = datetime.fromtimestamp(payload["exp"], tz=UTC)
    assert expires > datetime.now(UTC) + timedelta(days=6)
