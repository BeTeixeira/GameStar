import enum
import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Boolean, DateTime, Enum, Integer, String, Uuid, false, func, true
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database import Base

if TYPE_CHECKING:  # só para o mypy: em tempo de execução seria import circular
    from app.domain.models.review import Review


class UserRole(str, enum.Enum):
    admin = "admin"
    user = "user"
    moderator = "moderator"


class AccountType(str, enum.Enum):
    """Tipo de conta escolhido no cadastro (não muda depois)."""

    normal = "normal"
    especialista = "especialista"


class ExpertArea(str, enum.Enum):
    """Área de atuação de uma conta especialista."""

    influencer = "influencer"
    jornalista = "jornalista"
    dev = "dev"
    empresa = "empresa"


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="userrole", native_enum=False, length=10),
        nullable=False,
        default=UserRole.user,
        index=True,
    )
    github_id: Mapped[str | None] = mapped_column(
        String(64), unique=True, nullable=True, index=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Conta especialista: avaliações com selo, pode ser seguida por outros usuários
    account_type: Mapped[AccountType] = mapped_column(
        Enum(AccountType, name="accounttype", native_enum=False, length=15),
        nullable=False,
        default=AccountType.normal,
        server_default=AccountType.normal.value,
    )
    expertise_area: Mapped[ExpertArea | None] = mapped_column(
        Enum(ExpertArea, name="expertarea", native_enum=False, length=15), nullable=True
    )
    company: Mapped[str | None] = mapped_column(String(80), nullable=True)

    # Perfil público
    display_name: Mapped[str | None] = mapped_column(String(60), nullable=True)
    bio: Mapped[str | None] = mapped_column(String(160), nullable=True)
    # Caminho relativo servido pela API (ex: "/uploads/avatars/<uuid>.gif"); GIFs ficam animados
    avatar_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    banner_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    # Enquadramento escolhido no app ({"x", "y", "zoom"}); a imagem guardada fica intacta,
    # assim o GIF continua animado e dá para reajustar sem enviar de novo
    avatar_crop: Mapped[dict[str, float] | None] = mapped_column(JSON, nullable=True)
    banner_crop: Mapped[dict[str, float] | None] = mapped_column(JSON, nullable=True)
    # Personalização equipada (ids de app/domain/cosmetic_catalog.py); None = padrão do app
    theme_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    border_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    name_style_id: Mapped[str | None] = mapped_column(String(40), nullable=True)

    # Preferências (só o próprio usuário vê)
    notify_friend_requests: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=true(), nullable=False
    )
    notify_comments: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=true(), nullable=False
    )
    notify_recommendations: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false(), nullable=False
    )
    private_profile: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false(), nullable=False
    )
    # Só vale com private_profile: esconde os comentários nas páginas de jogos e no feed
    # de quem não é amigo (a nota continua contando na média do jogo)
    hide_game_comments: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false(), nullable=False
    )
    # Só vale com private_profile: esconde as listas de jogos (Jogando, Zerados...) de quem
    # não é amigo
    hide_library: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false(), nullable=False
    )
    # Até 3 jogos em destaque no perfil, na ordem escolhida (ids em texto); None = nenhum
    featured_game_ids: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    is_muted: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=false(), nullable=False
    )
    # Versão da sessão, gravada no token ("ver"). Trocar a senha aumenta: os tokens
    # antigos (outros aparelhos) param de valer. Token sem "ver" conta como 0.
    token_version: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    # Papel de quem desativou a conta ("admin" ou "moderator"); None se ativa
    deactivated_by_role: Mapped[str | None] = mapped_column(String(10), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )

    @property
    def is_expert(self) -> bool:
        return self.account_type == AccountType.especialista

    @property
    def is_moderator(self) -> bool:
        return self.role == UserRole.moderator

    @property
    def can_moderate(self) -> bool:
        return self.role in (UserRole.moderator, UserRole.admin)

    @property
    def hides_profile_content(self) -> bool:
        """Perfil privado de verdade: conta especialista é sempre pública."""
        return self.private_profile and not self.is_expert

    @property
    def hides_game_comments(self) -> bool:
        return self.hides_profile_content and self.hide_game_comments

    @property
    def hides_library(self) -> bool:
        return self.hides_profile_content and self.hide_library

    reviews: Mapped[list["Review"]] = relationship(  # noqa: F821
        "Review", back_populates="user", cascade="all, delete-orphan"
    )
