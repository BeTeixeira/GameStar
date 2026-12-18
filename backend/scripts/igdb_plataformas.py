"""Preenche as plataformas (Steam, Xbox, Switch...) dos jogos que já estão no catálogo.

Para cada jogo ligado ao IGDB (com igdb_id) e ainda sem plataforma, chama a rota de admin
POST /games/{id}/igdb-platforms, que consulta o IGDB no servidor e salva. Jogos sem igdb_id
são listados no fim: ligue-os antes com scripts/igdb_atualizar_catalogo.py ou marque as
plataformas à mão na tela do admin.

As chaves do IGDB ficam no servidor (Render), nunca aqui. A senha é pedida sem aparecer na
tela. Rode de dentro de backend:

Simulação (só mostra, não salva; rode antes):
    .venv\\Scripts\\python scripts\\igdb_plataformas.py --simular --email SEU_EMAIL
        --base-url https://gamestar-api.onrender.com

De verdade: o mesmo comando sem --simular.

Opções: --todos (refaz também os jogos que já têm plataforma), --delay (segundos entre jogos).
"""

import argparse
import sys
import time
from typing import Any

import httpx
from aplicar_categorias import fetch_games
from import_steam_games import API, login, read_password

IGDB_BUSY_RETRIES = 3
IGDB_BUSY_WAIT = 30  # o IGDB recusa consultas demais seguidas: espera e tenta de novo


def games_to_fill(
    games: list[dict[str, Any]], *, redo: bool
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """(jogos que o IGDB vai preencher, jogos sem igdb_id que ficam para o admin)."""
    pending = [g for g in games if redo or not g.get("platforms")]
    return [g for g in pending if g.get("igdb_id")], [g for g in pending if not g.get("igdb_id")]


def fill_one(client: httpx.Client, game: dict[str, Any], save: bool) -> httpx.Response:
    for attempt in range(IGDB_BUSY_RETRIES + 1):
        resp = client.post(f"{API}/games/{game['id']}/igdb-platforms", params={"save": save})
        busy = resp.status_code == 400 and "unavailable" in resp.text
        if not busy or attempt == IGDB_BUSY_RETRIES:
            return resp
        print(f"  IGDB ocupado, esperando {IGDB_BUSY_WAIT}s...", flush=True)
        time.sleep(IGDB_BUSY_WAIT)
    return resp


def main() -> None:
    sys.stdout.reconfigure(errors="replace")  # type: ignore[union-attr]
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--simular", action="store_true", help="só mostra, não salva")
    parser.add_argument("--email", required=True, help="e-mail da conta admin")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--todos", action="store_true", help="refaz quem já tem plataforma")
    parser.add_argument("--delay", type=float, default=0.3)
    args = parser.parse_args()

    password = read_password(args.email)
    counts = {"ok": 0, "vazio": 0, "erro": 0}
    with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=120) as client:
        games = fetch_games(client)
        login(client, args.email, password)
        linked, unlinked = games_to_fill(games, redo=args.todos)
        print(f"API: {args.base_url}  |  jogos: {len(games)}  |  para preencher: {len(linked)}")
        for n, game in enumerate(linked, 1):
            resp = fill_one(client, game, save=not args.simular)
            prefix = f"[{n}/{len(linked)}]"
            if resp.status_code != 200:
                counts["erro"] += 1
                print(f"{prefix} ! {game['title']}  ({resp.status_code} {resp.text[:120]})")
            else:
                platforms = resp.json()["platforms"]
                counts["ok" if platforms else "vazio"] += 1
                print(f"{prefix} ~ {game['title']}: {', '.join(platforms) or '(nenhuma)'}")
            time.sleep(args.delay)

    verb = "seriam preenchidos" if args.simular else "preenchidos"
    print(
        f"\n{verb}: {counts['ok']}  |  IGDB sem plataforma conhecida: {counts['vazio']}  |  "
        f"erros: {counts['erro']}  |  sem número do IGDB: {len(unlinked)}"
    )
    for game in unlinked:
        print(f"  ? {game['title']} (marque no admin)")
    if args.simular:
        print("\n(simulação: nada foi salvo)")


if __name__ == "__main__":
    main()
