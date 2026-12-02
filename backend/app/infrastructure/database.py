import asyncio
import logging
from collections.abc import AsyncGenerator, AsyncIterator, Awaitable, Callable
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


logger = logging.getLogger(__name__)

AfterCommitTask = Callable[[], Awaitable[None]]
_AFTER_COMMIT = "after_commit_tasks"
# Referências das tarefas em andamento (sem isso o asyncio pode descartá-las no meio)
_background: set["asyncio.Task[None]"] = set()


def run_after_commit(session: AsyncSession, task: AfterCommitTask) -> None:
    """Agenda `task` para depois que a requisição gravar (ex.: push, apagar arquivo).
    Roda em segundo plano, sem segurar a resposta; se a requisição falhar, não roda."""
    session.info.setdefault(_AFTER_COMMIT, []).append(task)


async def _run_safely(task: AfterCommitTask) -> None:
    try:
        await task()
    except Exception:
        # tarefa de segundo plano nunca derruba nada: só fica no log (e no Sentry)
        logger.exception("Background task failed")


def start_after_commit_tasks(session: AsyncSession) -> None:
    """Dispara o que foi agendado com run_after_commit (chamado logo após o commit)."""
    for task in session.info.pop(_AFTER_COMMIT, []):
        running = asyncio.create_task(_run_safely(task))
        _background.add(running)
        running.add_done_callback(_background.discard)


async def wait_for_background_tasks() -> None:
    """Espera as tarefas em segundo plano (testes e desligamento da API)."""
    while _background:
        await asyncio.gather(*list(_background))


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
            session.info.pop(_AFTER_COMMIT, None)  # nada gravado: nada de push
            await session.rollback()
            raise
        start_after_commit_tasks(session)


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    async with session_scope(AsyncSessionLocal) as session:
        yield session
