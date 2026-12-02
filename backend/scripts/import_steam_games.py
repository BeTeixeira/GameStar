"""Cadastra no catálogo os jogos da Steam listados em scripts/catalogo_steam.txt.

Para cada número da Steam, pede à API o formulário preenchido (POST /games/steam-import:
título, gênero, desenvolvedora, data, descrição em português, capa e fotos) e cadastra o
jogo (POST /games). Jogo que já está no catálogo é pulado: pode rodar de novo sem duplicar.

A senha do admin é pedida na hora (não aparece na tela nem fica no histórico).

Uso, dentro de backend/ com o .venv:
    .venv\\Scripts\\python scripts\\import_steam_games.py --email SEU_EMAIL_DE_ADMIN
    .venv\\Scripts\\python scripts\\import_steam_games.py --email SEU_EMAIL --base-url https://gamestar-api.onrender.com

Opções: --file (outra lista), --limit N (só os N primeiros, para testar), --delay (segundos
entre jogos; a Steam limita consultas por minuto).
"""

import argparse
import getpass
import sys
import time
from pathlib import Path

import httpx

DEFAULT_FILE = Path(__file__).resolve().parent / "catalogo_steam.txt"
API = "/api/v1"
STEAM_BUSY_RETRIES = 3
STEAM_BUSY_WAIT = 60  # a Steam recusa consultas demais seguidas: espera e tenta de novo


def read_ids(path: Path) -> list[tuple[int, str]]:
    """(número da Steam, nome para conferência) de cada linha que começa com número."""
    games: list[tuple[int, str]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        text = line.strip()
        if not text or text.startswith("#"):
            continue
        number, _, comment = text.partition("#")
        games.append((int(number.strip()), comment.strip()))
    return games


def login(client: httpx.Client, email: str, password: str) -> None:
    resp = client.post(f"{API}/auth/token", data={"username": email, "password": password})
    if resp.status_code != 200:
        sys.exit(f"Login falhou ({resp.status_code}): {resp.text}")
    token = resp.json()["access_token"]
    me = client.get(f"{API}/users/me", headers={"Authorization": f"Bearer {token}"}).json()
    if me.get("role") != "admin":
        sys.exit("Essa conta não é admin: só admin cadastra jogos.")
    client.headers["Authorization"] = f"Bearer {token}"


def import_one(client: httpx.Client, app_id: int) -> tuple[str, str]:
    """Devolve (resultado, detalhe): resultado é "novo", "existe" ou "erro"."""
    for attempt in range(STEAM_BUSY_RETRIES + 1):
        draft = client.post(f"{API}/games/steam-import", json={"url": str(app_id)})
        if draft.status_code == 409:
            return "existe", draft.json().get("detail", "")
        if (
            draft.status_code == 400
            and "unavailable" in draft.text
            and attempt < STEAM_BUSY_RETRIES
        ):
            print(f"    Steam ocupada; esperando {STEAM_BUSY_WAIT}s...", flush=True)
            time.sleep(STEAM_BUSY_WAIT)
            continue
        if draft.status_code != 200:
            return "erro", f"importar ({draft.status_code}): {draft.text[:200]}"
        created = client.post(f"{API}/games", json=draft.json())
        if created.status_code != 201:
            return "erro", f"cadastrar ({created.status_code}): {created.text[:200]}"
        return "novo", created.json()["title"]
    return "erro", "a Steam continuou recusando; rode de novo mais tarde"


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--email", required=True, help="e-mail da conta admin")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--file", type=Path, default=DEFAULT_FILE)
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--delay", type=float, default=2.0)
    args = parser.parse_args()

    games = read_ids(args.file)[: args.limit]
    if sys.stdin.isatty():
        password = getpass.getpass(f"Senha do admin {args.email}: ")
    else:
        # senha vinda de um pipe (automação): no Windows o getpass só lê do teclado
        password = sys.stdin.readline().rstrip("\n")
    print(f"API: {args.base_url}  |  jogos na lista: {len(games)}")

    # timeout alto: no Render grátis a primeira chamada pode levar 1 minuto (API acordando)
    with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=120) as client:
        login(client, args.email, password)
        counts = {"novo": 0, "existe": 0, "erro": 0}
        errors: list[str] = []
        for n, (app_id, name) in enumerate(games, 1):
            result, detail = import_one(client, app_id)
            counts[result] += 1
            mark = {"novo": "+", "existe": "=", "erro": "!"}[result]
            extra = detail if result == "erro" else ""
            print(f"[{n}/{len(games)}] {mark} {app_id} {name}  {extra}", flush=True)
            if result == "erro":
                errors.append(f"{app_id} {name}: {detail}")
            time.sleep(args.delay)

    print(
        f"\nNovos: {counts['novo']}  |  já existiam: {counts['existe']}  |  erros: {counts['erro']}"
    )
    for line in errors:
        print(f"  ! {line}")


if __name__ == "__main__":
    main()
