import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.core.security import MAX_PASSWORD_BYTES
from app.domain.models.user import AccountType, ExpertArea, User, UserRole


def _password_fits_bcrypt(value: str) -> str:
    if len(value.encode()) > MAX_PASSWORD_BYTES:
        raise ValueError(f"Password must be at most {MAX_PASSWORD_BYTES} bytes.")
    return value


def _lowercase_email(value: str | None) -> str | None:
    """E-mail não diferencia maiúsculas: "Ana@Gmail.com" e "ana@gmail.com" são a mesma conta."""
    return value.lower() if value else value


def _blank_to_none(value: object) -> object:
    """ "" ou só espaços = campo vazio (None)."""
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


# Limites do enquadramento: x/y de -1 (borda esquerda/de cima) a 1 (direita/de baixo),
# 0 = centro; zoom abaixo de 1 mostra a imagem inteira com sobra, acima aproxima
CROP_OFFSET_LIMIT = 1.0
CROP_ZOOM_MIN = 0.2
CROP_ZOOM_MAX = 5.0


class ImageCrop(BaseModel):
    """Enquadramento da foto ou do fundo do perfil (o app aplica na hora de mostrar)."""

    x: float = Field(..., ge=-CROP_OFFSET_LIMIT, le=CROP_OFFSET_LIMIT)
    y: float = Field(..., ge=-CROP_OFFSET_LIMIT, le=CROP_OFFSET_LIMIT)
    zoom: float = Field(..., ge=CROP_ZOOM_MIN, le=CROP_ZOOM_MAX)


class UserCreate(BaseModel):
    """Cadastro público: cria sempre conta normal. Conta especialista não é criada
    por aqui (terá um fluxo próprio, com confirmação)."""

    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)

    _password_limit = field_validator("password")(_password_fits_bcrypt)
    _email_lower = field_validator("email")(_lowercase_email)


class UserUpdate(BaseModel):
    username: str | None = Field(None, min_length=3, max_length=50)
    email: EmailStr | None = None
    display_name: str | None = Field(None, max_length=60)
    bio: str | None = Field(None, max_length=160)
    notify_friend_requests: bool | None = None
    notify_comments: bool | None = None
    notify_recommendations: bool | None = None
    private_profile: bool | None = None
    hide_game_comments: bool | None = None
    hide_library: bool | None = None
    # null = volta ao enquadramento padrão
    avatar_crop: ImageCrop | None = None
    banner_crop: ImageCrop | None = None
    # Só conta especialista (o service recusa para conta normal)
    company: str | None = Field(None, max_length=80)
    expertise_area: ExpertArea | None = None
    # Obrigatória só para trocar o próprio e-mail (o service confere)
    current_password: str | None = Field(None, max_length=200)

    # "" ou só espaços em nome de exibição/bio/empresa = apagar o campo
    _strip = field_validator("username", "display_name", "bio", "company", mode="before")(
        _blank_to_none
    )
    _email_lower = field_validator("email")(_lowercase_email)


class AccountTypeUpdate(BaseModel):
    """Admin define o tipo de conta (pelo id). Especialista exige área de atuação."""

    account_type: AccountType
    expertise_area: ExpertArea | None = None

    @model_validator(mode="after")
    def _check_area(self) -> "AccountTypeUpdate":
        if self.account_type == AccountType.especialista and self.expertise_area is None:
            raise ValueError("Expert accounts require an expertise_area.")
        if self.account_type == AccountType.normal:
            self.expertise_area = None
        return self


class UserStatusUpdate(BaseModel):
    """Admin ativa/desativa uma conta (conta desativada não consegue entrar)."""

    is_active: bool


class RoleUpdate(BaseModel):
    """Admin promove a moderador ou volta para usuário (admin não é definido pela API)."""

    role: Literal["user", "moderator"]


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)

    _password_limit = field_validator("new_password")(_password_fits_bcrypt)


class AccountDelete(BaseModel):
    password: str


def _empty_if_none(value: object) -> object:
    """Coluna JSON vazia (None) vira lista vazia na resposta."""
    return value if value is not None else []


class UserResponse(BaseModel):
    """Perfil público de um usuário."""

    model_config = {"from_attributes": True}

    id: uuid.UUID
    username: str
    email: str
    role: UserRole
    is_active: bool
    created_at: datetime
    display_name: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    banner_url: str | None = None
    avatar_crop: ImageCrop | None = None
    banner_crop: ImageCrop | None = None
    # personalização equipada (None = padrão do app)
    theme_id: str | None = None
    border_id: str | None = None
    name_style_id: str | None = None
    # jogos em destaque, na ordem escolhida (até 3)
    featured_game_ids: list[uuid.UUID] = []
    _no_featured = field_validator("featured_game_ids", mode="before")(_empty_if_none)
    private_profile: bool = False
    account_type: AccountType = AccountType.normal
    expertise_area: ExpertArea | None = None
    company: str | None = None
    followers_count: int = 0
    is_muted: bool = False
    deactivated_by_role: str | None = None

    @property
    def is_admin(self) -> bool:
        return self.role == UserRole.admin


class PublicProfile(BaseModel):
    """Perfil visto por outros usuários: sem e-mail; campos de moderação só para quem modera."""

    model_config = {"from_attributes": True}

    id: uuid.UUID
    username: str
    display_name: str | None = None
    avatar_url: str | None = None
    banner_url: str | None = None
    avatar_crop: ImageCrop | None = None
    banner_crop: ImageCrop | None = None
    # personalização equipada (None = padrão do app)
    theme_id: str | None = None
    border_id: str | None = None
    name_style_id: str | None = None
    # jogos em destaque, na ordem escolhida (até 3)
    featured_game_ids: list[uuid.UUID] = []
    bio: str | None = None
    account_type: AccountType = AccountType.normal
    expertise_area: ExpertArea | None = None
    company: str | None = None
    followers_count: int = 0
    role: UserRole
    is_active: bool | None = None
    is_muted: bool | None = None
    deactivated_by_role: str | None = None
    # True = perfil privado e quem vê não é amigo: bio e comentários do perfil escondidos
    content_hidden: bool = False
    # True = além disso, o dono escondeu as listas de jogos (o app não mostra o botão)
    library_hidden: bool = False

    _no_featured = field_validator("featured_game_ids", mode="before")(_empty_if_none)

    @classmethod
    def for_viewer(
        cls, user: User, viewer: User, *, hide_private_content: bool = False
    ) -> "PublicProfile":
        """Monta o perfil e apaga os campos de moderação se quem vê não modera.
        hide_private_content vem do UserService (perfil privado visto por quem não é amigo)."""
        profile = cls.model_validate(user)
        if not viewer.can_moderate:
            profile.is_active = None
            profile.is_muted = None
            profile.deactivated_by_role = None
        if hide_private_content:
            profile.bio = None
            profile.content_hidden = True
            profile.library_hidden = user.hide_library
        return profile


class UserMeResponse(UserResponse):
    """Usuário logado: perfil + preferências que só ele vê."""

    notify_friend_requests: bool = True
    notify_comments: bool = True
    notify_recommendations: bool = False
    hide_game_comments: bool = False
    hide_library: bool = False


# Jogos favoritos do perfil ("Em destaque"): o app mostra até 6
MAX_FEATURED_GAMES = 6


class FeaturedGamesUpdate(BaseModel):
    """Jogos em destaque, na ordem; lista vazia tira todos."""

    game_ids: list[uuid.UUID] = Field(..., max_length=MAX_FEATURED_GAMES)


class PasswordChangeResponse(BaseModel):
    """Token novo do aparelho que trocou a senha (os outros aparelhos são desconectados)."""

    access_token: str
    token_type: str = "bearer"
