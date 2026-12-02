"""As migrações sobem, descem e sobem de novo, e batem com os modelos.

A suíte normal cria as tabelas com Base.metadata.create_all, então uma migração
quebrada só apareceria no deploy (o Render roda "alembic upgrade head" ao subir).
Este teste roda o Alembic de verdade, num processo separado, contra um banco vazio:

- SQLite: sempre, num arquivo temporário.
- Postgres (o banco de produção): quando MIGRATIONS_POSTGRES_URL aponta para um
  banco vazio e descartável (o CI sobe um). Sem a variável, o caso é pulado.
"""

import os
import subprocess
import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[2]
POSTGRES_URL = os.getenv("MIGRATIONS_POSTGRES_URL", "")


def _alembic(database_url: str, *args: str) -> subprocess.CompletedProcess[str]:
    env = {**os.environ, "DATABASE_URL": database_url, "SECRET_KEY": "test"}
    return subprocess.run(
        [sys.executable, "-m", "alembic", *args],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        timeout=300,
    )


def _run_cycle(database_url: str) -> None:
    for step in (
        ("upgrade", "head"),
        ("downgrade", "base"),
        ("upgrade", "head"),
        # "check" falha se os modelos tiverem mudança sem migração correspondente
        ("check",),
    ):
        result = _alembic(database_url, *step)
        assert result.returncode == 0, (
            f"alembic {' '.join(step)} falhou:\n{result.stdout}\n{result.stderr}"
        )


def test_migrations_cycle_on_sqlite(tmp_path: Path) -> None:
    _run_cycle(f"sqlite+aiosqlite:///{(tmp_path / 'migrations.db').as_posix()}")


@pytest.mark.skipif(not POSTGRES_URL, reason="MIGRATIONS_POSTGRES_URL não definida")
def test_migrations_cycle_on_postgres() -> None:
    _run_cycle(POSTGRES_URL)
