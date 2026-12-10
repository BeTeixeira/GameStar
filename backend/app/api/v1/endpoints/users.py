import uuid
from typing import Literal

from fastapi import APIRouter, File, HTTPException, Query, Request, UploadFile, status

from app.api.dependencies import (
    AdminUser,
    CurrentUserFull,
    FollowServiceDep,
    ShowcaseServiceDep,
    UserServiceDep,
)
from app.core.rate_limit import client_ip, enforce, register_limiter
from app.core.security import create_access_token
from app.domain.models.user import UserRole
from app.domain.schemas.follow import FollowStatus
from app.domain.schemas.user import (
    AccountDelete,
    AccountTypeUpdate,
    FeaturedGamesUpdate,
    PasswordChange,
    PasswordChangeResponse,
    PublicProfile,
    RoleUpdate,
    UserCreate,
    UserMeResponse,
    UserResponse,
    UserStatusUpdate,
    UserUpdate,
)
from app.infrastructure.exceptions import ConflictError, NotFoundError
from app.infrastructure.storage import MAX_BYTES

AccountFilter = Literal["normais", "especialistas", "moderadores", "banidas", "admins"]

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserResponse])
async def list_users(
    service: UserServiceDep,
    _admin: AdminUser,
    q: str | None = Query(None, description="Busca por usuário, nome de exibição ou e-mail"),
    type: AccountFilter | None = Query(None, description="Filtro por tipo de conta"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
) -> list[UserResponse]:
    """Lista de contas (só admin: inclui e-mails)."""
    users = await service.list_users(query=q, account_filter=type, skip=skip, limit=limit)
    return [UserResponse.model_validate(u) for u in users]


# ── Conta do usuário logado ───────────────────────────────
# Declaradas antes de "/{user_id}": senão "me" seria lido como um id.
# Erros do service (400/404/409) viram resposta pelos handlers globais (main.py).


@router.get("/me", response_model=UserMeResponse)
async def get_me(current_user: CurrentUserFull) -> UserMeResponse:
    return UserMeResponse.model_validate(current_user)


@router.patch("/me", response_model=UserMeResponse)
async def update_me(
    data: UserUpdate, service: UserServiceDep, current_user: CurrentUserFull
) -> UserMeResponse:
    user = await service.update_user(current_user.id, data, requester=current_user)
    return UserMeResponse.model_validate(user)


@router.post("/me/password", response_model=PasswordChangeResponse)
async def change_my_password(
    data: PasswordChange, service: UserServiceDep, current_user: CurrentUserFull
) -> PasswordChangeResponse:
    """Troca a senha. Os outros aparelhos são desconectados; este recebe um token novo."""
    user = await service.change_password(current_user, data.current_password, data.new_password)
    token = create_access_token(str(user.id), role=user.role.value, version=user.token_version)
    return PasswordChangeResponse(access_token=token)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_account(
    data: AccountDelete, service: UserServiceDep, current_user: CurrentUserFull
) -> None:
    """Exclui a própria conta (com avaliações, lista e amizades). Pede a senha."""
    await service.delete_own_account(current_user, data.password)


@router.get("/me/following", response_model=list[PublicProfile])
async def list_my_following(
    service: FollowServiceDep, current_user: CurrentUserFull
) -> list[PublicProfile]:
    """Especialistas que o usuário logado segue (sem e-mail)."""
    following = await service.list_following(current_user.id)
    return [PublicProfile.for_viewer(u, current_user) for u in following]


@router.get("/me/followers", response_model=list[PublicProfile])
async def list_my_followers(
    service: FollowServiceDep,
    users: UserServiceDep,
    current_user: CurrentUserFull,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
) -> list[PublicProfile]:
    """Quem segue a conta especialista logada (mais recentes primeiro, sem e-mail)."""
    followers = await service.list_followers(current_user, skip=skip, limit=limit)
    hidden = await users.hidden_content_ids(current_user, followers)
    return [
        PublicProfile.for_viewer(u, current_user, hide_private_content=u.id in hidden)
        for u in followers
    ]


async def _read_upload(file: UploadFile) -> bytes:
    # lê 1 byte além do maior limite, para detectar arquivo grande sem ler tudo
    return await file.read(max(MAX_BYTES.values()) + 1)


@router.put("/me/featured", response_model=UserMeResponse)
async def set_my_featured_games(
    data: FeaturedGamesUpdate, service: ShowcaseServiceDep, current_user: CurrentUserFull
) -> UserMeResponse:
    """Até 3 jogos em destaque no perfil, na ordem da lista (vazia tira todos)."""
    user = await service.set_featured(current_user, data.game_ids)
    return UserMeResponse.model_validate(user)


@router.put("/me/avatar", response_model=UserMeResponse)
async def upload_my_avatar(
    service: UserServiceDep, current_user: CurrentUserFull, file: UploadFile = File(...)
) -> UserMeResponse:
    """Foto de perfil: PNG, JPG, WebP ou GIF (animado), até 5 MB."""
    user = await service.set_image(current_user, "avatars", await _read_upload(file))
    return UserMeResponse.model_validate(user)


@router.delete("/me/avatar", response_model=UserMeResponse)
async def remove_my_avatar(
    service: UserServiceDep, current_user: CurrentUserFull
) -> UserMeResponse:
    user = await service.remove_image(current_user, "avatars")
    return UserMeResponse.model_validate(user)


@router.put("/me/banner", response_model=UserMeResponse)
async def upload_my_banner(
    service: UserServiceDep, current_user: CurrentUserFull, file: UploadFile = File(...)
) -> UserMeResponse:
    """Fundo do perfil: PNG, JPG, WebP ou GIF (animado), até 10 MB."""
    user = await service.set_image(current_user, "banners", await _read_upload(file))
    return UserMeResponse.model_validate(user)


@router.delete("/me/banner", response_model=UserMeResponse)
async def remove_my_banner(
    service: UserServiceDep, current_user: CurrentUserFull
) -> UserMeResponse:
    user = await service.remove_image(current_user, "banners")
    return UserMeResponse.model_validate(user)


# ── Usuários por id ───────────────────────────────────────


@router.get("/{user_id}/profile", response_model=PublicProfile)
async def get_public_profile(
    user_id: uuid.UUID, service: UserServiceDep, current_user: CurrentUserFull
) -> PublicProfile:
    """Perfil público (sem e-mail). Campos de moderação só aparecem para moderador/admin."""
    user = await service.get_public_profile(current_user, user_id)
    hidden = await service.is_content_hidden(current_user, user)
    return PublicProfile.for_viewer(user, current_user, hide_private_content=hidden)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: uuid.UUID, service: UserServiceDep, current_user: CurrentUserFull
) -> UserResponse:
    """Dados completos (com e-mail): só o próprio usuário ou admin."""
    if current_user.id != user_id and current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own account.",
        )
    try:
        user = await service.get_user(user_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    return UserResponse.model_validate(user)


@router.post("/{user_id}/follow", response_model=FollowStatus)
async def follow_user(
    user_id: uuid.UUID, service: FollowServiceDep, current_user: CurrentUserFull
) -> FollowStatus:
    """Segue uma conta especialista (repetir não dá erro)."""
    count = await service.follow(current_user.id, user_id)
    return FollowStatus(user_id=user_id, following=True, followers_count=count)


@router.delete("/{user_id}/follow", response_model=FollowStatus)
async def unfollow_user(
    user_id: uuid.UUID, service: FollowServiceDep, current_user: CurrentUserFull
) -> FollowStatus:
    count = await service.unfollow(current_user.id, user_id)
    return FollowStatus(user_id=user_id, following=False, followers_count=count)


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(request: Request, data: UserCreate, service: UserServiceDep) -> UserResponse:
    enforce(register_limiter, client_ip(request))
    try:
        user = await service.create_user(data)
    except ConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return UserResponse.model_validate(user)


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: uuid.UUID,
    data: UserUpdate,
    service: UserServiceDep,
    current_user: CurrentUserFull,
) -> UserResponse:
    if current_user.id != user_id and current_user.role.value != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own profile.",
        )
    try:
        user = await service.update_user(user_id, data, requester=current_user)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    return UserResponse.model_validate(user)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: uuid.UUID,
    service: UserServiceDep,
    admin: AdminUser,
) -> None:
    await service.delete_by_admin(admin, user_id)


# ── Admin ─────────────────────────────────────────────────


@router.patch("/{user_id}/status", response_model=UserResponse)
async def set_user_status(
    user_id: uuid.UUID, data: UserStatusUpdate, service: UserServiceDep, admin: AdminUser
) -> UserResponse:
    """Desativa (não consegue mais entrar) ou reativa uma conta."""
    user = await service.set_active(admin, user_id, data.is_active)
    return UserResponse.model_validate(user)


@router.put("/{user_id}/account-type", response_model=UserResponse)
async def set_user_account_type(
    user_id: uuid.UUID, data: AccountTypeUpdate, service: UserServiceDep, _admin: AdminUser
) -> UserResponse:
    """Torna a conta especialista (exige expertise_area) ou volta para normal."""
    user = await service.set_account_type(user_id, data)
    return UserResponse.model_validate(user)


@router.put("/{user_id}/role", response_model=UserResponse)
async def set_user_role(
    user_id: uuid.UUID, data: RoleUpdate, service: UserServiceDep, _admin: AdminUser
) -> UserResponse:
    """Promove a moderador ou volta para usuário (não vale para admin nem especialista)."""
    user = await service.set_role(user_id, UserRole(data.role))
    return UserResponse.model_validate(user)
