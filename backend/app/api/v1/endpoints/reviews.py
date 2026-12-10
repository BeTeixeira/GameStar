import uuid
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, status

from app.api.dependencies import (
    CurrentUserFull,
    ModerationServiceDep,
    OptionalUser,
    ReviewServiceDep,
    UserServiceDep,
)
from app.domain.interfaces.review_repository import ReviewLikes
from app.domain.models.review import Review
from app.domain.schemas.moderation import ReportCreate
from app.domain.schemas.review import (
    GameRatingItem,
    ReviewCreate,
    ReviewResponse,
    ReviewUpdate,
)
from app.domain.schemas.user import ImageCrop
from app.infrastructure.exceptions import BadRequestError, ForbiddenError, NotFoundError

router = APIRouter(prefix="/reviews", tags=["reviews"])


def to_review_response(review: Review, likes: ReviewLikes | None = None) -> ReviewResponse:
    resp = ReviewResponse.model_validate(review)
    if likes is not None:
        resp.like_count = likes.counts.get(review.id, 0)
        resp.liked_by_me = review.id in likes.liked
    if review.user is not None:
        resp.username = review.user.username
        resp.display_name = review.user.display_name
        resp.avatar_url = review.user.avatar_url
        resp.avatar_crop = (
            ImageCrop.model_validate(review.user.avatar_crop) if review.user.avatar_crop else None
        )
        resp.is_expert = review.user.is_expert
        resp.expertise_area = review.user.expertise_area
    if review.game is not None:
        resp.game_title = review.game.title
        resp.game_cover_url = review.game.cover_image_url
    return resp


async def _with_likes(
    service: ReviewServiceDep, reviews: list[Review], viewer: OptionalUser
) -> list[ReviewResponse]:
    likes = await service.like_stats(reviews, viewer.id if viewer else None)
    return [to_review_response(r, likes) for r in reviews]


@router.get("/game/{game_id}", response_model=list[ReviewResponse])
async def list_reviews_by_game(
    game_id: uuid.UUID,
    service: ReviewServiceDep,
    viewer: OptionalUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    sort: Literal["recent", "useful"] = Query("recent"),
    friends_only: bool = Query(False, description="Só comentários dos amigos (precisa de login)"),
) -> list[ReviewResponse]:
    if friends_only and viewer is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Login required to filter by friends.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    reviews = await service.list_by_game(
        game_id,
        skip=skip,
        limit=limit,
        sort=sort,
        friends_of=viewer.id if friends_only and viewer else None,
        viewer=viewer,
    )
    return await _with_likes(service, reviews, viewer)


@router.get("/game/{game_id}/ratings", response_model=list[GameRatingItem])
async def list_game_ratings(game_id: uuid.UUID, service: ReviewServiceDep) -> list[GameRatingItem]:
    """Todas as notas do jogo, para a média e a distribuição de estrelas."""
    ratings = await service.ratings_by_game(game_id)
    return [GameRatingItem(rating=rating, is_expert=is_expert) for rating, is_expert in ratings]


@router.get("/user/{user_id}", response_model=list[ReviewResponse])
async def list_reviews_by_user(
    user_id: uuid.UUID,
    service: ReviewServiceDep,
    users: UserServiceDep,
    viewer: OptionalUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
) -> list[ReviewResponse]:
    """Comentários do perfil. Perfil privado: 403 para quem não é amigo."""
    await users.ensure_can_view_content(viewer, user_id)
    reviews = await service.list_by_user(user_id, skip=skip, limit=limit)
    return [to_review_response(r) for r in reviews]


@router.get("/game/{game_id}/my-reports", response_model=list[uuid.UUID])
async def my_reports_by_game(
    game_id: uuid.UUID, service: ModerationServiceDep, current_user: CurrentUserFull
) -> list[uuid.UUID]:
    """Ids das avaliações deste jogo que o usuário logado já denunciou."""
    return await service.my_reported_review_ids(current_user, game_id)


@router.get("/{review_id}", response_model=ReviewResponse)
async def get_review(
    review_id: uuid.UUID, service: ReviewServiceDep, viewer: OptionalUser
) -> ReviewResponse:
    try:
        review = await service.get_visible_review(review_id, viewer)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    [response] = await _with_likes(service, [review], viewer)
    return response


@router.post("", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
async def create_review(
    data: ReviewCreate,
    service: ReviewServiceDep,
    current_user: CurrentUserFull,
) -> ReviewResponse:
    try:
        review = await service.create_review(current_user, data)
    except BadRequestError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except ForbiddenError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    return to_review_response(review)


@router.patch("/{review_id}", response_model=ReviewResponse)
async def update_review(
    review_id: uuid.UUID,
    data: ReviewUpdate,
    service: ReviewServiceDep,
    current_user: CurrentUserFull,
) -> ReviewResponse:
    try:
        review = await service.update_review(review_id, current_user, data)
    except BadRequestError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except ForbiddenError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    [response] = await _with_likes(service, [review], current_user)
    return response


@router.post("/{review_id}/like", status_code=status.HTTP_204_NO_CONTENT)
async def like_review(
    review_id: uuid.UUID, service: ReviewServiceDep, current_user: CurrentUserFull
) -> None:
    """Marca o comentário como útil (curtir de novo não conta duas vezes)."""
    await service.like(review_id, current_user)


@router.delete("/{review_id}/like", status_code=status.HTTP_204_NO_CONTENT)
async def unlike_review(
    review_id: uuid.UUID, service: ReviewServiceDep, current_user: CurrentUserFull
) -> None:
    await service.unlike(review_id, current_user)


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review(
    review_id: uuid.UUID,
    service: ReviewServiceDep,
    current_user: CurrentUserFull,
) -> None:
    """Autor apaga a própria avaliação; admin/moderador apaga outras (moderação)."""
    try:
        await service.delete_review(review_id, current_user)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except ForbiddenError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.post("/{review_id}/report", status_code=status.HTTP_204_NO_CONTENT)
async def report_review(
    review_id: uuid.UUID,
    data: ReportCreate,
    service: ModerationServiceDep,
    current_user: CurrentUserFull,
) -> None:
    """Denuncia um comentário à moderação (denunciar de novo não cria outra denúncia)."""
    await service.report(current_user, review_id, data.reason)
