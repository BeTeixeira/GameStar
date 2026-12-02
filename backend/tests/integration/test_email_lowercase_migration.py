"""Migração que passa os e-mails para minúsculas, com dados de verdade num SQLite.

- e-mail com maiúscula vira minúsculo, e o original fica guardado numa tabela de cópia;
- contas antigas que só diferem nas maiúsculas ("Caio@" e "caio@") NÃO são mexidas:
  juntar as duas quebraria o índice único e a API não subiria no deploy;
- desfazer (downgrade) devolve os e-mails originais.
"""

import sqlite3
import uuid
from pathlib import Path

from tests.integration.test_migrations import _alembic

BEFORE = "a7b8c9d0e1f2"  # revisão anterior (token_version)
BACKUP_TABLE = "backup_users_email_20261202"


def _insert_user(db: Path, email: str) -> None:
    with sqlite3.connect(db) as conn:
        conn.execute(
            "INSERT INTO users (id, username, email, hashed_password, role, is_active)"
            " VALUES (?, ?, ?, 'x', 'user', 1)",
            (uuid.uuid4().hex, f"u_{uuid.uuid4().hex[:8]}", email),
        )


def _emails(db: Path) -> set[str]:
    with sqlite3.connect(db) as conn:
        return {row[0] for row in conn.execute("SELECT email FROM users")}


def _tables(db: Path) -> set[str]:
    with sqlite3.connect(db) as conn:
        return {row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}


def _run(url: str, *args: str) -> None:
    result = _alembic(url, *args)
    assert result.returncode == 0, f"alembic {' '.join(args)}:\n{result.stdout}\n{result.stderr}"


def test_lowercase_migration_keeps_collisions_and_can_be_undone(tmp_path: Path) -> None:
    db = tmp_path / "emails.db"
    url = f"sqlite+aiosqlite:///{db.as_posix()}"
    _run(url, "upgrade", BEFORE)
    for email in ("Ana@Gmail.com", "bia@gmail.com", "Caio@X.com", "caio@x.com"):
        _insert_user(db, email)

    _run(url, "upgrade", "head")
    assert _emails(db) == {"ana@gmail.com", "bia@gmail.com", "Caio@X.com", "caio@x.com"}
    with sqlite3.connect(db) as conn:
        saved = {row[0] for row in conn.execute(f"SELECT email FROM {BACKUP_TABLE}")}
    assert saved == {"Ana@Gmail.com"}  # só o que mudou

    _run(url, "downgrade", BEFORE)
    assert _emails(db) == {"Ana@Gmail.com", "bia@gmail.com", "Caio@X.com", "caio@x.com"}
    assert BACKUP_TABLE not in _tables(db)

    _run(url, "upgrade", "head")
    assert "ana@gmail.com" in _emails(db)
