from pydantic import BaseModel, Field

from app.domain.schemas.game import GameCreate


class SteamImportRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=500, description="Link da Steam ou número")


class GameDraft(GameCreate):
    """Formulário preenchido com os dados da Steam. Nada é salvo até o admin enviar."""

    steam_app_id: int
