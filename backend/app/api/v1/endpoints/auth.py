from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel

from app.api.dependencies import UserServiceDep
from app.core.rate_limit import client_ip, enforce, login_email_limiter, login_limiter
from app.core.security import create_access_token, verify_password_async

router = APIRouter(prefix="/auth", tags=["auth"])


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/token", response_model=TokenResponse)
async def login(
    request: Request,
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    user_service: UserServiceDep,
) -> TokenResponse:
    email_key = form.username.strip().lower()
    # Só por e-mail: trocar de IP a cada tentativa não burla o bloqueio
    enforce(login_email_limiter, email_key)
    # Por IP + email: limita chute de senha numa conta sem travar testers no mesmo wifi
    enforce(login_limiter, f"{client_ip(request)}|{email_key}")
    user = await user_service._repo.get_by_email(form.username)  # noqa: SLF001
    if not user or not await verify_password_async(form.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user.")
    return TokenResponse(
        access_token=create_access_token(
            str(user.id), role=user.role.value, version=user.token_version
        )
    )
