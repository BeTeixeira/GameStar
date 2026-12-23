import uuid

from fastapi import APIRouter, HTTPException, Query, status

from app.api.dependencies import (
    AdminUser,
    CurrentUserFull,
    GameFriendsServiceDep,
    GameServiceDep,
    IgdbImportServiceDep,
    SocialServiceDep,
    SteamImportServiceDep,
)
from app.domain.schemas.feed import FeedGameRating
from app.domain.schemas.game import GameCreate, GameResponse, GameUpdate
from app.domain.schemas.game_friends import GameFriend, GameFriendsSummary
from app.domain.schemas.igdb_import import (
    SEARCH_TEXT_MAX_LENGTH,
    IgdbGameDraft,
    IgdbImportRequest,
    IgdbPlatforms,
    IgdbSearchResult,
)
from app.domain.schemas.social import SocialGame, TrendingGame
from app.domain.schemas.steam_import import GameDraft, SteamImportRequest
from app.infrastructure.exceptions import NotFoundError
from app.services.game_friends_service import MAX_FRIENDS_SHOWN
from app.services.social_service import SocialScope

router = APIRouter(prefix="/games", tags=["games"])


@router.get("", response_model=list[GameResponse])
async def list_games(
    service: GameServiceDep,
    q: str | None = Query(None, description="Search by title, developer or genre"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
) -> list[GameResponse]:
    if q and q.strip():
        games = await service.search_games(q.strip(), skip=skip, limit=limit)
    else:
        games = await service.list_games(skip=skip, limit=limit)
    return [GameResponse.model_validate(g) for g in games]


# Antes de "/{game_id}": senão "igdb-search" seria lido como id de jogo
@router.get("/igdb-search", response_model=list[IgdbSearchResult])
async def search_igdb(
    service: IgdbImportServiceDep,
    _admin: AdminUser,
    q: str = Query(..., max_length=SEARCH_TEXT_MAX_LENGTH, description="Nome do jogo"),
) -> list[IgdbSearchResult]:
    """Lista curta de jogos completos do IGDB com esse nome (só admin)."""
    return await service.search(q)


# Também antes de "/{game_id}"
@router.get("/trending", response_model=list[TrendingGame])
async def trending_games(
    service: SocialServiceDep,
    current_user: CurrentUserFull,
    days: int = Query(7, ge=1, le=90),
    limit: int = Query(10, ge=1, le=50),
    scope: SocialScope = Query("all", description="Comentários de todos ou só dos amigos"),
) -> list[TrendingGame]:
    """Jogos com mais comentários nos últimos dias."""
    return [
        TrendingGame(
            game=SocialGame.model_validate(item.game),
            comment_count=item.comment_count,
            game_rating=FeedGameRating.model_validate(item.rating),
        )
        for item in await service.trending(current_user, days=days, limit=limit, scope=scope)
    ]


@router.get("/{game_id}/friends", response_model=GameFriendsSummary)
async def game_friends(
    game_id: uuid.UUID,
    service: GameFriendsServiceDep,
    current_user: CurrentUserFull,
    limit: int = Query(MAX_FRIENDS_SHOWN, ge=1, le=100),
) -> GameFriendsSummary:
    """Amigos do usuário logado que comentaram ou têm este jogo na lista (aba Amigos)."""
    result = await service.summary(current_user.id, game_id, limit)
    return GameFriendsSummary(
        friends_total=result.friends_total,
        friend_count=result.friend_count,
        friend_average=result.friend_average,
        playing_now=result.playing_now,
        friends=[
            GameFriend.model_validate(f).model_copy(
                update={"status": result.statuses.get(f.id), "rating": result.ratings.get(f.id)}
            )
            for f in result.friends
        ],
        completed_count=result.completed_count,
        completed_by=[GameFriend.model_validate(f) for f in result.completed_by],
    )


@router.get("/{game_id}", response_model=GameResponse)
async def get_game(game_id: uuid.UUID, service: GameServiceDep) -> GameResponse:
    try:
        game = await service.get_game(game_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    return GameResponse.model_validate(game)


@router.post("", response_model=GameResponse, status_code=status.HTTP_201_CREATED)
async def create_game(
    data: GameCreate,
    service: GameServiceDep,
    _admin: AdminUser,
) -> GameResponse:
    game = await service.create_game(data)
    return GameResponse.model_validate(game)


@router.post("/steam-import", response_model=GameDraft)
async def import_from_steam(
    data: SteamImportRequest,
    service: SteamImportServiceDep,
    _admin: AdminUser,
) -> GameDraft:
    """Busca o jogo na Steam e devolve o formulário preenchido. Não salva nada."""
    return await service.import_draft(data.url)


@router.post("/igdb-import", response_model=IgdbGameDraft)
async def import_from_igdb(
    data: IgdbImportRequest,
    service: IgdbImportServiceDep,
    _admin: AdminUser,
) -> IgdbGameDraft:
    """Busca o jogo no IGDB (link ou número) e devolve o formulário preenchido. Não salva."""
    return await service.import_draft(data.url)


@router.post("/{game_id}/igdb-platforms", response_model=IgdbPlatforms)
async def platforms_from_igdb(
    game_id: uuid.UUID,
    service: IgdbImportServiceDep,
    _admin: AdminUser,
    save: bool = Query(True, description="False só mostra, sem salvar"),
) -> IgdbPlatforms:
    """Preenche as plataformas de um jogo do catálogo pelo número dele no IGDB."""
    return await service.platforms_for(game_id, save=save)


@router.patch("/{game_id}", response_model=GameResponse)
async def update_game(
    game_id: uuid.UUID,
    data: GameUpdate,
    service: GameServiceDep,
    _admin: AdminUser,
) -> GameResponse:
    try:
        game = await service.update_game(game_id, data)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    return GameResponse.model_validate(game)


@router.delete("/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_game(
    game_id: uuid.UUID,
    service: GameServiceDep,
    _admin: AdminUser,
) -> None:
    try:
        await service.delete_game(game_id)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
