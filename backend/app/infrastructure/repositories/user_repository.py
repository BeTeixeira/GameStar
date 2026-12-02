import uuid

from sqlalchemy import and_, case, false, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.domain.interfaces.user_repository import AbstractUserRepository
from app.domain.models.user import AccountType, User, UserRole
from app.domain.schemas.user import UserCreate, UserUpdate
from app.infrastructure.exceptions import ConflictError
from app.infrastructure.repositories.search import LIKE_ESCAPE, contains_pattern

_REQUIRED_FIELDS = {"username", "email"}

_ACCOUNT_FILTERS = {
    "normais": and_(User.role == UserRole.user, User.account_type == AccountType.normal),
    "especialistas": User.account_type == AccountType.especialista,
    "moderadores": User.role == UserRole.moderator,
    "admins": User.role == UserRole.admin,
    "banidas": User.is_active == false(),
}


def _conflict(exc: IntegrityError) -> ConflictError:
    """Índice único de e-mail ou de usuário (mesmas mensagens do UserService)."""
    if "email" in str(exc.orig).lower():
        return ConflictError("Email is already registered.")
    return ConflictError("Username is already taken.")


class UserRepository(AbstractUserRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        result = await self._session.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    async def get_many(self, user_ids: list[uuid.UUID]) -> list[User]:
        if not user_ids:
            return []
        result = await self._session.execute(select(User).where(User.id.in_(user_ids)))
        return list(result.scalars().all())

    async def get_by_email(self, email: str) -> User | None:
        """Sem diferenciar maiúsculas. Contas antigas que só diferem nas maiúsculas
        (de antes da migração que padronizou os e-mails): vale a escrita exata."""
        typed = email.strip()
        result = await self._session.execute(
            select(User)
            .where(func.lower(User.email) == typed.lower())
            .order_by(case((User.email == typed, 0), else_=1), User.created_at)
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def get_by_username(self, username: str) -> User | None:
        result = await self._session.execute(select(User).where(User.username == username))
        return result.scalar_one_or_none()

    async def list_filtered(
        self, query: str | None, account_filter: str | None, *, skip: int = 0, limit: int = 20
    ) -> list[User]:
        statement = select(User)
        if query:
            pattern = contains_pattern(query)
            statement = statement.where(
                or_(
                    User.username.ilike(pattern, escape=LIKE_ESCAPE),
                    User.display_name.ilike(pattern, escape=LIKE_ESCAPE),
                    User.email.ilike(pattern, escape=LIKE_ESCAPE),
                )
            )
        condition = _ACCOUNT_FILTERS.get(account_filter or "")
        if condition is not None:
            statement = statement.where(condition)
        result = await self._session.execute(
            statement.order_by(User.created_at.desc()).offset(skip).limit(limit)
        )
        return list(result.scalars().all())

    async def create(self, data: UserCreate) -> User:
        user = User(
            username=data.username,
            email=data.email,
            hashed_password=hash_password(data.password),
        )
        # o service já confere duplicados; aqui pega dois envios quase juntos (toque duplo)
        try:
            async with self._session.begin_nested():
                self._session.add(user)
        except IntegrityError as exc:
            raise _conflict(exc) from exc
        await self._session.refresh(user)
        return user

    async def update(self, user: User, data: UserUpdate) -> User:
        # current_password só confirma a troca de e-mail: não é coluna
        changes = data.model_dump(exclude_unset=True, exclude={"current_password"})
        for field, value in changes.items():
            if value is None and field in _REQUIRED_FIELDS:
                continue  # username/email não podem ficar vazios
            setattr(user, field, value)
        try:
            async with self._session.begin_nested():
                await self._session.flush()
        except IntegrityError as exc:
            raise _conflict(exc) from exc
        await self._session.refresh(user)
        return user

    async def set_password(self, user: User, hashed_password: str) -> None:
        user.hashed_password = hashed_password
        await self._session.flush()

    async def set_field(self, user: User, field: str, value: object) -> User:
        setattr(user, field, value)
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def get_by_github_id(self, github_id: str) -> User | None:
        result = await self._session.execute(select(User).where(User.github_id == github_id))
        return result.scalar_one_or_none()

    async def delete(self, user: User) -> None:
        await self._session.delete(user)
        await self._session.flush()
