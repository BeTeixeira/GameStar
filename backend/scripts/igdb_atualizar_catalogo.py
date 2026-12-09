"""Atualiza os jogos que já estão no catálogo: liga cada um ao IGDB e troca sinopses.

  - Número do IGDB: para cada jogo ainda sem igdb_id, procura o nome no IGDB pela nossa API
    (GET /games/igdb-search) e só grava quando o nome é igual (com o ano de lançamento
    desempatando). Nome diferente (ex.: título em português da Steam) fica como está.
    Com o número, o app reconhece o jogo e não deixa importar de novo pelo IGDB.
  - Sinopse: troca a dos jogos listados em scripts/sinopses_catalogo.csv (colunas Título e
    Sinopse), feita para as sinopses que estavam em inglês ou vazias.

  - Nome: troca os nomes listados em RENAMES (ex.: "God of War" vira "God of War (2018)"
    para não confundir com o de 2005). O ano no fim do nome também escolhe o lançamento certo
    no IGDB.

Nada é apagado: só muda o nome dos jogos de RENAMES, o igdb_id (quando estava vazio) e a
sinopse dos jogos da lista.
As rotas do IGDB são só para admin, então até a simulação pede a senha (sem mostrar na
tela). Rode de dentro de backend:

Simulação (só lê, não muda nada; rode antes):
    .venv\\Scripts\\python scripts\\igdb_atualizar_catalogo.py --simular --email SEU_EMAIL
        --base-url https://gamestar-api.onrender.com

De verdade: o mesmo comando sem --simular.

Opções: --sinopses (outro CSV), --sem-igdb (só as sinopses), --delay (segundos entre buscas).
"""

import argparse
import csv
import sys
import time
from pathlib import Path
from typing import Any

import httpx
from aplicar_categorias import fetch_games
from import_igdb_games import pick_match, search, split_year
from import_steam_games import API, login, normalize_title, read_password

DEFAULT_SYNOPSES = Path(__file__).resolve().parent / "sinopses_catalogo.csv"
# Nome atual → nome novo, para jogos que têm homônimo (o ano separa um do outro).
RENAMES = {"God of War": "God of War (2018)"}


def read_synopses(path: Path) -> dict[str, str]:
    """Nome normalizado do jogo → sinopse nova."""
    with path.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter=";"))
    return {
        normalize_title(row["Título"]): row["Sinopse"].strip()
        for row in rows
        if (row.get("Título") or "").strip() and (row.get("Sinopse") or "").strip()
    }


def release_year(game: dict[str, Any]) -> int | None:
    date = str(game.get("release_date") or "")
    return int(date[:4]) if date[:4].isdigit() else None


def synopsis_change(game: dict[str, Any], synopses: dict[str, str]) -> str | None:
    new = synopses.get(normalize_title(game["title"]))
    return new if new and new != (game.get("description") or "") else None


def main() -> None:
    sys.stdout.reconfigure(errors="replace")  # type: ignore[union-attr]
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--simular", action="store_true", help="só mostra, não muda nada")
    parser.add_argument("--email", required=True, help="e-mail da conta admin")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--sinopses", type=Path, default=DEFAULT_SYNOPSES)
    parser.add_argument("--sem-igdb", action="store_true", help="não liga os jogos ao IGDB")
    parser.add_argument("--delay", type=float, default=0.5)
    args = parser.parse_args()

    synopses = read_synopses(args.sinopses)
    password = read_password(args.email)
    counts = {"igdb": 0, "sinopse": 0, "nome": 0, "sem_par": 0, "erro": 0}
    notes: list[str] = []
    with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=120) as client:
        games = fetch_games(client)
        login(client, args.email, password)
        print(f"API: {args.base_url}  |  jogos no catálogo: {len(games)}")
        used = {g["igdb_id"] for g in games if g.get("igdb_id")}
        for n, game in enumerate(games, 1):
            prefix = f"[{n}/{len(games)}]"
            body: dict[str, Any] = {}
            new_synopsis = synopsis_change(game, synopses)
            if new_synopsis:
                body["description"] = new_synopsis
            title = RENAMES.get(game["title"], game["title"])
            if title != game["title"]:
                body["title"] = title
            if not args.sem_igdb and not game.get("igdb_id"):
                name, name_year = split_year(title)
                found, match = pick_match(
                    search(client, name), name, name_year or release_year(game)
                )
                if found == "exato" and match and match["igdb_id"] not in used:
                    body["igdb_id"] = match["igdb_id"]
                    used.add(match["igdb_id"])
                else:
                    counts["sem_par"] += 1
                time.sleep(args.delay)
            if not body:
                continue
            labels = {"description": "sinopse", "title": f"nome → {title}"}
            changes = ", ".join(
                f"IGDB {body['igdb_id']}" if k == "igdb_id" else labels[k] for k in body
            )
            if not args.simular:
                resp = client.patch(f"{API}/games/{game['id']}", json=body)
                if resp.status_code != 200:
                    counts["erro"] += 1
                    notes.append(f"! {game['title']}: {resp.status_code} {resp.text[:200]}")
                    print(f"{prefix} ! {game['title']}  ({resp.status_code})", flush=True)
                    continue
            counts["igdb"] += "igdb_id" in body
            counts["sinopse"] += "description" in body
            counts["nome"] += "title" in body
            print(f"{prefix} ~ {game['title']}: {changes}", flush=True)

    verb = "seriam" if args.simular else "foram"
    print(
        f"\nLigados ao IGDB: {counts['igdb']}  |  sinopses trocadas: {counts['sinopse']}  |  "
        f"sem nome igual no IGDB: {counts['sem_par']}  |  erros: {counts['erro']}  ({verb})"
    )
    for line in notes:
        print(f"  {line}")
    if args.simular:
        print("\n(simulação: nada foi mudado)")


if __name__ == "__main__":
    main()
