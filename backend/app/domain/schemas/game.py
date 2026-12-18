import uuid
from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, Field, field_validator

from app.domain.game_categories import check_category, check_styles
from app.domain.game_platforms import check_platforms

MAX_SCREENSHOTS = 20
ScreenshotUrl = Annotated[str, Field(min_length=1, max_length=500)]


class GameCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    genre: str | None = Field(None, max_length=100)
    category: str | None = None
    styles: list[str] = Field(default_factory=list)
    platforms: list[str] = Field(default_factory=list)
    developer: str | None = Field(None, max_length=200)
    release_date: date | None = None
    description: str | None = None
    cover_image_url: str | None = Field(None, max_length=500)
    screenshots: list[ScreenshotUrl] = Field(default_factory=list, max_length=MAX_SCREENSHOTS)
    steam_app_id: int | None = Field(None, ge=1)
    igdb_id: int | None = Field(default=None, ge=1)

    _category = field_validator("category")(check_category)
    _styles = field_validator("styles")(check_styles)
    _platforms = field_validator("platforms")(check_platforms)


class GameUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=200)
    genre: str | None = None
    category: str | None = None
    styles: list[str] | None = None
    platforms: list[str] | None = None
    developer: str | None = None
    release_date: date | None = None
    description: str | None = None
    cover_image_url: str | None = Field(None, max_length=500)
    screenshots: list[ScreenshotUrl] | None = Field(None, max_length=MAX_SCREENSHOTS)
    steam_app_id: int | None = Field(None, ge=1)
    igdb_id: int | None = Field(default=None, ge=1)

    @field_validator("screenshots")
    @classmethod
    def _null_clears_gallery(cls, value: list[str] | None) -> list[str]:
        # "screenshots": null apaga a galeria (a coluna não aceita nulo)
        return value or []

    _category = field_validator("category")(check_category)
    # "styles": null apaga os estilos (a coluna não aceita nulo)
    _styles = field_validator("styles")(check_styles)
    # "platforms": null apaga as plataformas (a coluna não aceita nulo)
    _platforms = field_validator("platforms")(check_platforms)


class GameResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: uuid.UUID
    title: str
    genre: str | None
    category: str | None = None
    styles: list[str] = []
    platforms: list[str] = []
    developer: str | None
    release_date: date | None
    description: str | None
    cover_image_url: str | None
    screenshots: list[str] = []
    steam_app_id: int | None = None
    igdb_id: int | None = None
    created_at: datetime
