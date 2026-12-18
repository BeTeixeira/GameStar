import uuid
from datetime import UTC, date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Date, DateTime, Integer, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database import Base

if TYPE_CHECKING:  # só para o mypy: em tempo de execução seria import circular
    from app.domain.models.review import Review


class Game(Base):
    __tablename__ = "games"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    genre: Mapped[str | None] = mapped_column(String(100))
    # Categoria principal e até 3 estilos da lista oficial (app/domain/game_categories.py)
    category: Mapped[str | None] = mapped_column(String(60), index=True)
    styles: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=list, server_default="[]"
    )
    # Plataformas do filtro do catálogo (app/domain/game_platforms.py): Steam, Xbox, Switch...
    platforms: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=list, server_default="[]"
    )
    developer: Mapped[str | None] = mapped_column(String(200))
    release_date: Mapped[date | None] = mapped_column(Date)
    description: Mapped[str | None] = mapped_column(Text)
    cover_image_url: Mapped[str | None] = mapped_column(String(500))
    # URLs das fotos da galeria da página do jogo, na ordem de exibição
    screenshots: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=list, server_default="[]"
    )
    # Número do jogo na loja da Steam: evita cadastrar o mesmo jogo duas vezes
    steam_app_id: Mapped[int | None] = mapped_column(Integer, unique=True, index=True)
    # Número do jogo no IGDB (banco de jogos de todas as plataformas), pelo mesmo motivo
    igdb_id: Mapped[int | None] = mapped_column(Integer, unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )

    reviews: Mapped[list["Review"]] = relationship(  # noqa: F821
        "Review", back_populates="game", cascade="all, delete-orphan"
    )
