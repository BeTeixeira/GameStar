"""A lista de denúncias não pode fazer consultas a mais para cada comentário denunciado.

Antes eram 2 consultas por grupo de denúncia (o comentário e o autor): com 20 grupos,
40 consultas só para montar a tela da moderação.
"""

from collections.abc import Iterator
from contextlib import contextmanager

from httpx import AsyncClient
from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import (
    API,
    create_game,
    make_admin,
    make_moderator,
    register_and_login,
)


@contextmanager
def _count_queries(db_session: AsyncSession) -> Iterator[list[str]]:
    statements: list[str] = []
    engine = db_session.bind.sync_engine  # type: ignore[union-attr]

    def _record(conn, cursor, statement, *_args) -> None:  # type: ignore[no-untyped-def]
        statements.append(statement)

    event.listen(engine, "before_cursor_execute", _record)
    try:
        yield statements
    finally:
        event.remove(engine, "before_cursor_execute", _record)


async def _reported_reviews(
    client: AsyncClient, db_session: AsyncSession, how_many: int
) -> dict[str, str]:
    """Cria `how_many` comentários denunciados e devolve os headers de um moderador."""
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    _, reporter = await register_and_login(client)
    for i in range(how_many):
        game_id = await create_game(client, admin_headers, title=f"Denúncias {i}")
        _, author = await register_and_login(client)
        resp = await client.post(
            f"{API}/reviews", json={"game_id": game_id, "rating": 3, "body": "x"}, headers=author
        )
        resp = await client.post(
            f"{API}/reviews/{resp.json()['id']}/report", json={"reason": "spam"}, headers=reporter
        )
        assert resp.status_code == 204, resp.text
    mod_id, mod_headers = await register_and_login(client)
    await make_moderator(db_session, mod_id)
    return mod_headers


async def _queries_to_list(
    client: AsyncClient, db_session: AsyncSession, headers: dict[str, str], expected: int
) -> int:
    with _count_queries(db_session) as statements:
        resp = await client.get(f"{API}/moderation/reports", headers=headers)
    assert resp.status_code == 200, resp.text
    assert len(resp.json()) == expected
    return len(statements)


async def test_report_list_with_many_groups_uses_the_same_number_of_queries(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _reported_reviews(client, db_session, 2)
    few = await _queries_to_list(client, db_session, headers, expected=2)

    # mais 4 comentários denunciados, mesma tela
    more = await _reported_reviews(client, db_session, 4)
    many = await _queries_to_list(client, db_session, more, expected=6)

    assert many == few
