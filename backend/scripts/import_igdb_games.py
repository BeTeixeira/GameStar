"""Cadastra no catálogo os jogos do IGDB listados em scripts/catalogo_igdb.csv.

O CSV (separador ;) tem as colunas Jogo, Ano e Sinopse. Para cada linha o script:
  1. pula o jogo se o catálogo já tem um com o mesmo nome (=);
  2. procura o nome no IGDB pela nossa API (GET /games/igdb-search) e só aceita o
     resultado de nome igual; com o Ano preenchido, prefere o lançamento daquele ano;
  3. pede o formulário preenchido (POST /games/igdb-import), que traz categoria, estilos,
     capa, fotos e a sinopse em português da Steam quando o jogo também está lá;
  4. quando a sinopse vem só em inglês, usa a da coluna Sinopse do CSV;
  5. cadastra o jogo (POST /games).

Para separar jogos de mesmo nome, coloque o ano no fim do Jogo, ex.: "God of War (2005)". O
script procura "God of War" no IGDB, escolhe o lançamento daquele ano e cadastra com o nome
que está no CSV, com o ano.

Nome parecido mas não igual (~) e nome não achado (?) não são cadastrados: o script mostra
os nomes que o IGDB tem, para você corrigir a linha do CSV.

As rotas do IGDB são só para admin, então até a simulação pede a senha (sem mostrar na
tela). As chaves do IGDB ficam no servidor (Render), nunca aqui. Rode de dentro de backend:

Simulação (só lê, não cadastra nada; rode antes):
    .venv\\Scripts\\python scripts\\import_igdb_games.py --simular --email SEU_EMAIL
        --base-url https://gamestar-api.onrender.com

Importação de verdade: o mesmo comando sem --simular.

Opções: --arquivo (outro CSV), --limit N (só os N primeiros), --delay (segundos entre jogos).
"""

import argparse
import csv
import re
import sys
import time
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx
from import_steam_games import API, fetch_catalog, login, normalize_title, read_password

DEFAULT_FILE = Path(__file__).resolve().parent / "catalogo_igdb.csv"
SEARCH_MAX_LENGTH = 100  # limite da rota de busca
IGDB_BUSY_RETRIES = 3
IGDB_BUSY_WAIT = 30  # o IGDB recusa consultas demais seguidas: espera e tenta de novo
YEAR_SUFFIX = re.compile(r"^(?P<name>.*\S)\s*\((?P<year>\d{4})\)$")


@dataclass
class Wanted:
    title: str
    year: int | None
    synopsis: str


def read_list(path: Path) -> list[Wanted]:
    with path.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter=";"))
    wanted: list[Wanted] = []
    for row in rows:
        title = (row.get("Jogo") or "").strip()
        if not title or title.startswith("#"):
            continue
        year = (row.get("Ano") or "").strip()
        wanted.append(
            Wanted(title, int(year) if year.isdigit() else None, (row.get("Sinopse") or "").strip())
        )
    return wanted


def split_year(title: str) -> tuple[str, int | None]:
    """Ex.: "God of War (2005)" vira ("God of War", 2005): o ano no nome separa jogos homônimos."""
    found = YEAR_SUFFIX.match(title.strip())
    if not found:
        return title.strip(), None
    return found["name"], int(found["year"])


def pick_match(
    results: list[dict[str, Any]], title: str, year: int | None
) -> tuple[str, dict[str, Any] | None]:
    """("exato" | "parecido" | "nao_achou", resultado). Só "exato" é seguro para usar."""
    wanted = normalize_title(title)
    same_name = [r for r in results if normalize_title(str(r.get("title", ""))) == wanted]
    if same_name:
        same_year = [r for r in same_name if year and r.get("year") == year]
        return "exato", (same_year or same_name)[0]
    if results:
        return "parecido", results[0]
    return "nao_achou", None


def search(client: httpx.Client, title: str) -> list[dict[str, Any]]:
    for attempt in range(IGDB_BUSY_RETRIES + 1):
        resp = client.get(f"{API}/games/igdb-search", params={"q": title[:SEARCH_MAX_LENGTH]})
        if resp.status_code == 400 and "unavailable" in resp.text and attempt < IGDB_BUSY_RETRIES:
            time.sleep(IGDB_BUSY_WAIT)
            continue
        if resp.status_code == 400 and "not configured" in resp.text:
            sys.exit("O IGDB não está configurado no servidor (faltam as chaves no Render).")
        resp.raise_for_status()
        result: list[dict[str, Any]] = resp.json()
        return result
    return []


def simpler_query(title: str) -> str:
    """Busca alternativa sem acentos e pontuação: a busca do IGDB falha com "+" e às vezes
    com acento ("Pokémon GO", "Advance Wars 1+2")."""
    plain = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^\w\s']", " ", plain).split())


def find(
    client: httpx.Client, name: str, year: int | None
) -> tuple[str, dict[str, Any] | None, list[dict[str, Any]]]:
    """pick_match na busca normal e, se não achar o nome igual, na busca simplificada."""
    results = search(client, name)
    found, match = pick_match(results, name, year)
    alternative = simpler_query(name)
    if found != "exato" and alternative and alternative != name:
        more = search(client, alternative)
        found2, match2 = pick_match(more, name, year)
        if found2 == "exato" or not results:
            return found2, match2, more
    return found, match, results


def game_body(draft: dict[str, Any], synopsis: str) -> tuple[dict[str, Any], bool]:
    """Corpo do POST /games (o rascunho, com a sinopse do CSV no lugar da inglesa) e se a
    sinopse ficou em inglês mesmo assim."""
    body = {k: v for k, v in draft.items() if k != "description_in_english"}
    in_english = bool(draft.get("description_in_english"))
    if synopsis and (in_english or not draft.get("description")):
        body["description"] = synopsis
        in_english = False
    return body, in_english


def import_one(
    client: httpx.Client, igdb_id: int, synopsis: str, save: bool, title: str | None = None
) -> tuple[str, str, dict[str, Any] | None]:
    """("novo" | "existe" | "erro", detalhe, corpo do jogo). Com title, cadastra com esse nome
    (o do CSV, que pode ter o ano no fim) no lugar do nome do IGDB."""
    for attempt in range(IGDB_BUSY_RETRIES + 1):
        resp = client.post(f"{API}/games/igdb-import", json={"url": str(igdb_id)})
        if resp.status_code == 400 and "unavailable" in resp.text and attempt < IGDB_BUSY_RETRIES:
            time.sleep(IGDB_BUSY_WAIT)
            continue
        break
    if resp.status_code == 409:
        return "existe", "já está no catálogo", None
    if resp.status_code != 200:
        return "erro", f"rascunho {resp.status_code}: {resp.text[:200]}", None
    body, in_english = game_body(resp.json(), synopsis)
    if title:
        body["title"] = title
    detail = "inglês" if in_english else ""
    if not save:
        return "novo", detail, body
    created = client.post(f"{API}/games", json=body)
    if created.status_code == 409:
        return "existe", "já está no catálogo", None
    if created.status_code != 201:
        return "erro", f"cadastro {created.status_code}: {created.text[:200]}", None
    return "novo", detail, body


def main() -> None:
    sys.stdout.reconfigure(errors="replace")  # type: ignore[union-attr]
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--simular", action="store_true", help="só mostra, não cadastra")
    parser.add_argument("--email", required=True, help="e-mail da conta admin")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--arquivo", type=Path, default=DEFAULT_FILE)
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--delay", type=float, default=1.0)
    args = parser.parse_args()

    wanted = read_list(args.arquivo)[: args.limit]
    password = read_password(args.email)
    print(f"API: {args.base_url}  |  jogos na lista: {len(wanted)}")

    counts = {"novo": 0, "existe": 0, "parecido": 0, "nao_achou": 0, "erro": 0}
    notes: list[str] = []
    # timeout alto: no Render grátis a primeira chamada pode levar 1 minuto (API acordando)
    with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=120) as client:
        catalog = fetch_catalog(client)
        login(client, args.email, password)
        for n, item in enumerate(wanted, 1):
            prefix = f"[{n}/{len(wanted)}]"
            same = catalog.by_name.get(normalize_title(item.title))
            if same is not None:
                counts["existe"] += 1
                print(f"{prefix} = {item.title}  (já existe: {same})", flush=True)
                continue
            name, name_year = split_year(item.title)
            found, match, results = find(client, name, item.year or name_year)
            if found != "exato" or match is None:
                counts[found] += 1
                names = ", ".join(f"{r['title']} ({r.get('year') or '?'})" for r in results[:3])
                mark = "~" if found == "parecido" else "?"
                line = f"{item.title}: IGDB tem {names or 'nada'}"
                print(f"{prefix} {mark} {line}", flush=True)
                notes.append(f"{mark} {line}")
                continue
            result, detail, body = import_one(
                client, match["igdb_id"], item.synopsis, not args.simular, title=item.title
            )
            counts[result] += 1
            if result == "novo" and body:
                catalog.add(body["title"], body.get("steam_app_id"))
                styles = ", ".join(body.get("styles") or [])
                info = (
                    f"{body.get('category') or 'sem categoria'}{' | ' + styles if styles else ''}"
                )
                print(
                    f"{prefix} + {body['title']} ({match.get('year') or '?'})  [{info}]", flush=True
                )
                if detail == "inglês":
                    notes.append(f"EN {body['title']}: sinopse ficou em inglês, traduza no app")
            else:
                mark = "=" if result == "existe" else "!"
                print(f"{prefix} {mark} {item.title}  ({detail})", flush=True)
                if result == "erro":
                    notes.append(f"! {item.title}: {detail}")
            time.sleep(args.delay)

    verb = "seriam cadastrados" if args.simular else "cadastrados"
    print(
        f"\nNovos {verb}: {counts['novo']}  |  já existiam: {counts['existe']}  |  "
        f"nome parecido: {counts['parecido']}  |  não achados: {counts['nao_achou']}  |  "
        f"erros: {counts['erro']}"
    )
    for line in notes:
        print(f"  {line}")
    if args.simular:
        print("\n(simulação: nada foi cadastrado)")


if __name__ == "__main__":
    main()
