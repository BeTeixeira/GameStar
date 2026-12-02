import asyncio
import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.router import router as v1_router
from app.core.config import settings
from app.core.logging import configure_logging
from app.infrastructure.database import get_db_session, wait_for_background_tasks
from app.infrastructure.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)
from app.infrastructure.storage import UPLOAD_URL_PREFIX, upload_root

configure_logging()
logger = logging.getLogger(__name__)

# Sentry (opcional): só liga com SENTRY_DSN definido. Os erros 500 chegam no painel do sentry.io.
if settings.sentry_dsn:
    import sentry_sdk

    sentry_sdk.init(
        dsn=settings.sentry_dsn,
        environment=settings.app_env,
        traces_sample_rate=0.0,
    )


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Starting up Gamestar API — env=%s", settings.app_env)
    yield
    # pushes e limpezas em segundo plano terminam antes de desligar (deploy no Render)
    try:
        await asyncio.wait_for(wait_for_background_tasks(), timeout=10)
    except TimeoutError:
        logger.warning("Background tasks still running at shutdown.")
    logger.info("Shutting down Gamestar API.")


app = FastAPI(
    title="Gamestar API",
    description="RESTful API for the Gamestar game catalogue and reviews platform.",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
    debug=settings.app_debug,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allow_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(v1_router)

# Fotos e fundos de perfil enviados pelos usuários (GIFs servidos como estão, animados)
app.mount(UPLOAD_URL_PREFIX, StaticFiles(directory=upload_root()), name="uploads")


# --- Global exception handlers ---


@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_404_NOT_FOUND, content={"detail": str(exc)})


@app.exception_handler(BadRequestError)
async def bad_request_handler(request: Request, exc: BadRequestError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content={"detail": str(exc)})


@app.exception_handler(ConflictError)
async def conflict_handler(request: Request, exc: ConflictError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_409_CONFLICT, content={"detail": str(exc)})


@app.exception_handler(ForbiddenError)
async def forbidden_handler(request: Request, exc: ForbiddenError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_403_FORBIDDEN, content={"detail": str(exc)})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled exception on %s %s", request.method, request.url)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected error occurred."},
    )


@app.get("/health", tags=["health"])
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/health/db", tags=["health"])
async def health_check_db(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> dict[str, str]:
    """Consulta o banco. O ping externo (UptimeRobot) usa esta rota para manter o Render
    e o Supabase acordados (o Supabase pausa projetos gratuitos sem uso por 1 semana)."""
    await session.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}
