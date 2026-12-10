from datetime import datetime

from pydantic import BaseModel, Field

from app.services.cosmetic_service import CosmeticCollection, Equipped

COSMETIC_ID_MAX = 40


class UserCosmeticResponse(BaseModel):
    model_config = {"from_attributes": True}

    kind: str
    item_id: str
    redeemed_at: datetime


class EquippedCosmetics(BaseModel):
    """O que aparece no perfil. `null` = padrão do app: tema Ultravioleta, sem borda e
    nome padrão."""

    theme_id: str | None = Field(..., max_length=COSMETIC_ID_MAX)
    border_id: str | None = Field(..., max_length=COSMETIC_ID_MAX)
    name_style_id: str | None = Field(..., max_length=COSMETIC_ID_MAX)

    def to_equipped(self) -> Equipped:
        return Equipped(self.theme_id, self.border_id, self.name_style_id)


class CosmeticCollectionResponse(BaseModel):
    owned: list[UserCosmeticResponse]
    equipped: EquippedCosmetics

    @classmethod
    def from_collection(cls, collection: CosmeticCollection) -> "CosmeticCollectionResponse":
        eq = collection.equipped
        return cls(
            owned=[UserCosmeticResponse.model_validate(item) for item in collection.owned],
            equipped=EquippedCosmetics(
                theme_id=eq.theme_id, border_id=eq.border_id, name_style_id=eq.name_style_id
            ),
        )
