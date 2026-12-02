from collections.abc import AsyncGenerator, AsyncIterator
from contextlib import asynccontextmanager

from sqlalchemy import event
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

_is_sqlite = settings.database_url.startswith("sqlite")

engine = create_async_engine(
    settings.database_url,
    echo=settings.app_debug,
    **({} if _is_sqlite else {"pool_pre_ping": True, "pool_size": 10, "max_overflow": 20}),
    **({"connect_args": {"check_same_thread": False}} if _is_sqlite else {}),
)

def configure_sqlite(async_engine: AsyncEngine) -> None:
    """Ajustes do SQLite (testes e modo demonstração); o Postgres já se comporta assim."""

    @event.listens_for(async_engine.sync_engine, "connect")
    def _on_connect(dbapi_connection, _record) -> None:  # type: ignore[no-untyped-def]
        # SQLite vem com FOREIGN KEY desligado: sem isso, ON DELETE CASCADE não roda
        # (ex: excluir uma conta deixaria amizades e itens da lista órfãos)
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
        # O driver sqlite3 abre a transação sozinho e não antes de um SAVEPOINT: o
        # RELEASE de um begin_nested() gravava de vez. Desliga isso e o SQLAlchemy
        # passa a abrir a transação (BEGIN abaixo), como no Postgres.
        dbapi_connection.isolation_level = None

    @event.listens_for(async_engine.sync_engine, "begin")
    def _on_begin(conn) -> None:  # type: ignore[no-untyped-def]
        conn.exec_driver_sql("BEGIN")


if _is_sqlite:
    configure_sqlite(engine)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    expire_on_commit=False,
    class_=AsyncSession,
)


class Base(DeclarativeBase):
    pass


@asynccontextmanager
async def session_scope(
    factory: async_sessionmaker[AsyncSession],
) -> AsyncIterator[AsyncSession]:
    """Uma sessão por requisição: grava tudo no fim ou desfaz tudo se der erro.
    Separado de get_db_session para os testes usarem outro banco."""
    async with factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    async with session_scope(AsyncSessionLocal) as session:
        yield session
