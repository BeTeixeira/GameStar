from pydantic import BaseModel, Field

from app.domain.schemas.game import GameCreate

SEARCH_TEXT_MAX_LENGTH = 100


class IgdbImportRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=500, description="Link do IGDB ou número")


class IgdbSearchResult(BaseModel):
    """Um jogo da lista de resultados da busca no IGDB (só o que a lista mostra)."""

    igdb_id: int
    title: str
    year: int | None = None
    cover_image_url: str | None = None
    platforms: list[str] = []


class IgdbGameDraft(GameCreate):
    """Formulário preenchido com os dados do IGDB. Nada é salvo até o admin enviar."""

    igdb_id: int
    # O IGDB só tem sinopse em inglês: o app avisa para traduzir antes de salvar
    description_in_english: bool = False


class IgdbPlatforms(BaseModel):
    """Plataformas que o IGDB indica para um jogo do catálogo e se elas foram salvas."""

    platforms: list[str]
    saved: bool
