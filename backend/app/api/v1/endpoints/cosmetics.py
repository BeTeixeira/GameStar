import uuid

from fastapi import APIRouter, status

from app.api.dependencies import CosmeticServiceDep, CurrentUser
from app.domain.schemas.cosmetic import CosmeticCollectionResponse, EquippedCosmetics

# Personalização do perfil (tema, borda, nome e combos). Erros de domínio viram 404/400/409
# pelos handlers globais (main.py).
router = APIRouter(prefix="/cosmetics", tags=["cosmetics"])


@router.get("/me", response_model=CosmeticCollectionResponse)
async def my_cosmetics(
    service: CosmeticServiceDep, current_user_id: CurrentUser
) -> CosmeticCollectionResponse:
    collection = await service.get_collection(uuid.UUID(current_user_id))
    return CosmeticCollectionResponse.from_collection(collection)


@router.post(
    "/{kind}/{item_id}/redeem",
    response_model=CosmeticCollectionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def redeem_cosmetic(
    kind: str, item_id: str, service: CosmeticServiceDep, current_user_id: CurrentUser
) -> CosmeticCollectionResponse:
    collection = await service.redeem(uuid.UUID(current_user_id), kind, item_id)
    return CosmeticCollectionResponse.from_collection(collection)


@router.put("/me/equipped", response_model=CosmeticCollectionResponse)
async def set_equipped_cosmetics(
    data: EquippedCosmetics, service: CosmeticServiceDep, current_user_id: CurrentUser
) -> CosmeticCollectionResponse:
    collection = await service.set_equipped(uuid.UUID(current_user_id), data.to_equipped())
    return CosmeticCollectionResponse.from_collection(collection)
