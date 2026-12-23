import uuid
from functools import lru_cache
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import decode_access_token
from app.domain.interfaces.igdb_store import AbstractIgdbStore
from app.domain.interfaces.steam_store import AbstractSteamStore
from app.domain.models.user import User, UserRole
from app.infrastructure.database import (
    AfterCommitTask,
    AsyncSessionLocal,
    get_db_session,
    run_after_commit,
    session_scope,
)
from app.infrastructure.igdb_store import IgdbStore
from app.infrastructure.push import PushSender
from app.infrastructure.repositories import (
    AdminStatsRepository,
    BadgeRepository,
    CosmeticRepository,
    ExpertRequestRepository,
    FollowRepository,
    FriendshipRepository,
    GameRepository,
    LibraryRepository,
    NotificationRepository,
    ReviewReportRepository,
    ReviewRepository,
    UserRepository,
)
from app.infrastructure.steam_store import SteamStore
from app.services import (
    AdminService,
    BadgeService,
    CosmeticService,
    ExpertRequestService,
    FeedService,
    FollowService,
    FriendshipService,
    GameFriendsService,
    GameService,
    IgdbImportService,
    LibraryService,
    ModerationService,
    NotificationService,
    ReviewService,
    ShowcaseService,
    SocialService,
    SteamImportService,
    UserService,
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token")
# Para rotas abertas que mudam a resposta quando há login (ex.: "você curtiu")
oauth2_optional = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)

DbSession = Annotated[AsyncSession, Depends(get_db_session)]


def get_user_service(session: DbSession) -> UserService:
    def defer(task: AfterCommitTask) -> None:
        run_after_commit(session, task)

    return UserService(
        UserRepository(session), friendships=FriendshipRepository(session), defer=defer
    )


def get_game_service(session: DbSession) -> GameService:
    return GameService(GameRepository(session))


def get_steam_store() -> AbstractSteamStore:
    return SteamStore()


def get_steam_import_service(
    session: DbSession, store: Annotated[AbstractSteamStore, Depends(get_steam_store)]
) -> SteamImportService:
    return SteamImportService(store, GameRepository(session))


@lru_cache
def get_igdb_store() -> AbstractIgdbStore | None:
    """Um cliente só para a API inteira: o token da Twitch fica guardado nele (em memória).
    None quando as chaves não estão no ambiente: a importação responde "not configured"."""
    if not settings.igdb_client_id or not settings.igdb_client_secret:
        return None
    return IgdbStore(settings.igdb_client_id, settings.igdb_client_secret)


def get_igdb_import_service(
    session: DbSession,
    store: Annotated[AbstractIgdbStore | None, Depends(get_igdb_store)],
    steam: Annotated[AbstractSteamStore, Depends(get_steam_store)],
) -> IgdbImportService:
    return IgdbImportService(store, GameRepository(session), steam)


def get_feed_service(session: DbSession) -> FeedService:
    return FeedService(
        ReviewRepository(session), GameRepository(session), FriendshipRepository(session)
    )


def get_library_service(session: DbSession) -> LibraryService:
    return LibraryService(LibraryRepository(session), GameRepository(session))


def get_badge_service(session: DbSession) -> BadgeService:
    return BadgeService(BadgeRepository(session), UserRepository(session))


def get_showcase_service(session: DbSession) -> ShowcaseService:
    return ShowcaseService(
        UserRepository(session),
        GameRepository(session),
        LibraryRepository(session),
        FriendshipRepository(session),
    )


def get_cosmetic_service(session: DbSession) -> CosmeticService:
    return CosmeticService(CosmeticRepository(session), UserRepository(session))


async def _delete_dead_push_tokens(tokens: list[str]) -> None:
    """Roda depois da resposta (o push sai em segundo plano): usa uma sessão própria."""
    async with session_scope(AsyncSessionLocal) as session:
        await NotificationRepository(session).delete_tokens(tokens)


def get_notification_service(session: DbSession) -> NotificationService:
    def defer(task: AfterCommitTask) -> None:
        run_after_commit(session, task)

    return NotificationService(
        NotificationRepository(session),
        PushSender(),
        defer=defer,
        clean_dead_tokens=_delete_dead_push_tokens,
    )


NotificationServiceDep = Annotated[NotificationService, Depends(get_notification_service)]


def get_friendship_service(
    session: DbSession, notifications: NotificationServiceDep
) -> FriendshipService:
    return FriendshipService(FriendshipRepository(session), UserRepository(session), notifications)


def get_follow_service(session: DbSession, notifications: NotificationServiceDep) -> FollowService:
    return FollowService(FollowRepository(session), UserRepository(session), notifications)


def get_moderation_service(
    session: DbSession, notifications: NotificationServiceDep
) -> ModerationService:
    return ModerationService(
        ReviewReportRepository(session),
        ReviewRepository(session),
        UserRepository(session),
        notifications,
    )


ModerationServiceDep = Annotated[ModerationService, Depends(get_moderation_service)]


def get_review_service(
    session: DbSession, notifications: NotificationServiceDep, moderation: ModerationServiceDep
) -> ReviewService:
    return ReviewService(
        ReviewRepository(session),
        notifications,
        moderation_hook=moderation.on_review_removed,
        friendships=FriendshipRepository(session),
        games=GameRepository(session),
    )


def get_game_friends_service(session: DbSession) -> GameFriendsService:
    return GameFriendsService(
        FriendshipRepository(session), ReviewRepository(session), LibraryRepository(session)
    )


def get_social_service(session: DbSession) -> SocialService:
    return SocialService(
        FriendshipRepository(session),
        LibraryRepository(session),
        ReviewRepository(session),
        GameRepository(session),
        UserRepository(session),
        FollowRepository(session),
    )


def get_expert_request_service(
    session: DbSession, notifications: NotificationServiceDep
) -> ExpertRequestService:
    return ExpertRequestService(
        ExpertRequestRepository(session), UserRepository(session), notifications
    )


def get_admin_service(session: DbSession) -> AdminService:
    return AdminService(AdminStatsRepository(session))


AdminServiceDep = Annotated[AdminService, Depends(get_admin_service)]
ExpertRequestServiceDep = Annotated[ExpertRequestService, Depends(get_expert_request_service)]
ReviewServiceDep = Annotated[ReviewService, Depends(get_review_service)]
GameFriendsServiceDep = Annotated[GameFriendsService, Depends(get_game_friends_service)]
UserServiceDep = Annotated[UserService, Depends(get_user_service)]
GameServiceDep = Annotated[GameService, Depends(get_game_service)]
FeedServiceDep = Annotated[FeedService, Depends(get_feed_service)]
SteamImportServiceDep = Annotated[SteamImportService, Depends(get_steam_import_service)]
IgdbImportServiceDep = Annotated[IgdbImportService, Depends(get_igdb_import_service)]
LibraryServiceDep = Annotated[LibraryService, Depends(get_library_service)]
BadgeServiceDep = Annotated[BadgeService, Depends(get_badge_service)]
ShowcaseServiceDep = Annotated[ShowcaseService, Depends(get_showcase_service)]
CosmeticServiceDep = Annotated[CosmeticService, Depends(get_cosmetic_service)]
FriendshipServiceDep = Annotated[FriendshipService, Depends(get_friendship_service)]
SocialServiceDep = Annotated[SocialService, Depends(get_social_service)]
FollowServiceDep = Annotated[FollowService, Depends(get_follow_service)]


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    user_service: UserServiceDep,
) -> User:
    credentials_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        # "sub" que não é um id válido (token adulterado ou de outro sistema) = 401, não 500
        user_id = uuid.UUID(str(payload.get("sub", "")))
        version = int(payload.get("ver", 0))
    except (ValueError, TypeError):
        raise credentials_exc

    user = await user_service.get_user_or_none(user_id)
    # versão diferente = a senha foi trocada em outro aparelho depois deste login
    if not user or not user.is_active or version != user.token_version:
        raise credentials_exc
    return user


async def get_optional_user(
    token: Annotated[str | None, Depends(oauth2_optional)],
    user_service: UserServiceDep,
) -> User | None:
    """Usuário logado, ou None sem token (token inválido também conta como visitante)."""
    if not token:
        return None
    try:
        payload = decode_access_token(token)
        user_id = uuid.UUID(str(payload.get("sub", "")))
        version = int(payload.get("ver", 0))
    except (ValueError, TypeError):
        return None
    user = await user_service.get_user_or_none(user_id)
    if not user or not user.is_active or version != user.token_version:
        return None
    return user


async def get_current_user_id(
    current_user: Annotated[User, Depends(get_current_user)],
) -> str:
    return str(current_user.id)


async def get_current_admin_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required.",
        )
    return current_user


async def get_current_moderator_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if not current_user.can_moderate:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Moderator access required.",
        )
    if current_user.is_muted:
        # silenciado não interage com comentários, nem moderando
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is muted.",
        )
    return current_user


CurrentUser = Annotated[str, Depends(get_current_user_id)]
CurrentUserFull = Annotated[User, Depends(get_current_user)]
OptionalUser = Annotated[User | None, Depends(get_optional_user)]
AdminUser = Annotated[User, Depends(get_current_admin_user)]
ModeratorUser = Annotated[User, Depends(get_current_moderator_user)]
