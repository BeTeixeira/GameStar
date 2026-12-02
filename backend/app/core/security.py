import asyncio
from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
import jwt

from app.core.config import settings

# O bcrypt só aceita senhas de até 72 bytes (acento conta 2). Os schemas recusam senha
# maior no cadastro e na troca; aqui ela só pode ser uma senha errada.
MAX_PASSWORD_BYTES = 72


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    if len(plain.encode()) > MAX_PASSWORD_BYTES:
        return False
    return bcrypt.checkpw(plain.encode(), hashed.encode())


# O bcrypt leva ~0,2 s de propósito (dificulta testar senhas). Nas rotas, use as versões
# async: o cálculo vai para outra thread e a API continua atendendo outras requisições.
async def hash_password_async(plain: str) -> str:
    return await asyncio.to_thread(hash_password, plain)


async def verify_password_async(plain: str, hashed: str) -> bool:
    return await asyncio.to_thread(verify_password, plain, hashed)


def create_access_token(
    subject: str | int,
    role: str = "user",
    extra: dict[str, Any] | None = None,
    *,
    version: int = 0,
) -> str:
    """version = User.token_version: o token só vale enquanto a versão do usuário for essa."""
    expire = datetime.now(UTC) + timedelta(minutes=settings.access_token_expire_minutes)
    payload: dict[str, Any] = {"sub": str(subject), "role": role, "exp": expire, "ver": version}
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    """Assinatura e validade conferidas pelo PyJWT (só o algoritmo configurado, nunca "none")."""
    try:
        payload: dict[str, Any] = jwt.decode(
            token, settings.secret_key, algorithms=[settings.algorithm]
        )
    except jwt.PyJWTError as exc:
        raise ValueError("Invalid or expired token") from exc
    return payload
