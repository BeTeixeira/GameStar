from fastapi import APIRouter, Query

from app.api.dependencies import CurrentUserFull, FeedServiceDep
from app.api.v1.endpoints.reviews import to_review_response
from app.domain.interfaces.review_repository import GameRatingSummary
from app.domain.schemas.feed import FeedGameRating, FeedInviteGame, FeedItem, FeedPage
from app.services.feed_service import FeedScope

# Feed de comentários (aba Feed do app): um comentário por tela, sorteado pela semente.
router = APIRouter(prefix="/feed", tags=["feed"])


def _rating(summary: GameRatingSummary | None) -> FeedGameRating | None:
    return FeedGameRating.model_validate(summary) if summary is not None else None


@router.get("", response_model=FeedPage)
async def get_feed(
    service: FeedServiceDep,
    current_user: CurrentUserFull,
    seed: int = Query(..., ge=0, description="Número aleatório escolhido pelo app na sessão"),
    page: int = Query(0, ge=0),
    invites: bool = Query(True, description="Intercala convites para avaliar jogos"),
    scope: FeedScope = Query("all", description="Todos, só amigos ou só especialistas"),
) -> FeedPage:
    result = await service.get_page(
        current_user, seed=seed, page=page, invites=invites, scope=scope
    )
    items: list[FeedItem] = []
    for entry in result.entries:
        if entry.review is not None:
            items.append(
                FeedItem(
                    kind="review",
                    review=to_review_response(entry.review, result.likes),
                    game_rating=_rating(entry.rating),
                )
            )
        elif entry.game is not None:
            items.append(
                FeedItem(
                    kind="invite",
                    game=FeedInviteGame(
                        id=entry.game.id,
                        title=entry.game.title,
                        cover_image_url=entry.game.cover_image_url,
                        review_count=entry.review_count,
                    ),
                    game_rating=_rating(entry.rating),
                )
            )
    return FeedPage(items=items, has_more=result.has_more)
