"""Preenche, na planilha de classificação, o que o IGDB diria de cada jogo.

Lê o CSV da proposta (colunas "Título", "IGDB: categoria", "IGDB: estilos"...), procura
cada título no IGDB e escreve um CSV novo com as colunas do IGDB preenchidas, mais o nome
e o número do jogo que o IGDB achou (para conferir se é o jogo certo).

Não mexe no banco nem no app: só lê o IGDB.

As chaves vêm do backend/.env (IGDB_CLIENT_ID e IGDB_CLIENT_SECRET), como na API. O script
nunca mostra os valores. Rode de dentro da pasta backend, tudo numa linha só:
    .venv\\Scripts\\python scripts\\igdb_comparar_categorias.py
        --arquivo "C:\\Users\\voce\\Downloads\\classificacao_jogos_proposta.csv"

Opções: --saida (outro nome para o CSV novo), --limit N (só os N primeiros, para testar).
"""

import argparse
import asyncio
import csv
import sys
from pathlib import Path

# Permite rodar como "python scripts/..." de dentro de backend/ (acha o pacote app)
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from import_steam_games import normalize_title  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.domain.interfaces.igdb_store import (  # noqa: E402
    AbstractIgdbStore,
    IgdbUnavailableError,
)
from app.infrastructure.igdb_store import IgdbStore  # noqa: E402
from app.services.igdb_categories import classify  # noqa: E402

SEARCH_LIMIT = 5
DELAY_SECONDS = 0.3  # o IGDB aceita 4 consultas por segundo
COLUMNS = ["IGDB: categoria", "IGDB: estilos", "IGDB: nome encontrado", "IGDB: número"]


async def compare(
    store: AbstractIgdbStore,
    path: Path,
    output: Path,
    limit: int | None = None,
    delay: float = DELAY_SECONDS,
) -> None:
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, delimiter=";")
        header = list(reader.fieldnames or [])
        rows = list(reader)[:limit]
    if "Título" not in header:
        sys.exit("A planilha precisa da coluna 'Título'.")
    header += [c for c in COLUMNS if c not in header]

    found = 0
    for index, row in enumerate(rows, start=1):
        title = row["Título"]
        try:
            games = await store.search(title, SEARCH_LIMIT, detailed=True)
        except IgdbUnavailableError:
            sys.exit(f"O IGDB não respondeu no jogo {index} ({title}). Rode de novo mais tarde.")
        wanted = normalize_title(title)
        # nome igual primeiro; senão o primeiro resultado da busca do IGDB
        game = next((g for g in games if normalize_title(str(g.get("name", ""))) == wanted), None)
        game = game or (games[0] if games else None)
        if game:
            found += 1
            category, styles = classify(game)
            row["IGDB: categoria"] = category or ""
            row["IGDB: estilos"] = ", ".join(styles)
            row["IGDB: nome encontrado"] = str(game.get("name", ""))
            row["IGDB: número"] = str(game.get("id", ""))
        else:
            row["IGDB: nome encontrado"] = "(não achou)"
        print(f"[{index}/{len(rows)}] {title} -> {row['IGDB: nome encontrado']}", flush=True)
        await asyncio.sleep(delay)

    with output.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=header, delimiter=";")
        writer.writeheader()
        writer.writerows(rows)
    print(f"\nAchados no IGDB: {found} de {len(rows)}. Planilha salva em: {output}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--arquivo", type=Path, required=True, help="CSV da proposta")
    parser.add_argument("--saida", type=Path, default=None)
    parser.add_argument("--limit", type=int, default=None)
    args = parser.parse_args()
    if not settings.igdb_client_id or not settings.igdb_client_secret:
        sys.exit("Coloque IGDB_CLIENT_ID e IGDB_CLIENT_SECRET no backend/.env antes de rodar.")
    output = args.saida or args.arquivo.with_name(args.arquivo.stem + "_igdb.csv")
    store = IgdbStore(settings.igdb_client_id, settings.igdb_client_secret)
    asyncio.run(compare(store, args.arquivo, output, args.limit))


if __name__ == "__main__":
    main()
