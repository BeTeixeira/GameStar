"""Cadastra no catálogo os jogos da Steam listados em scripts/catalogo_steam.txt.

Para cada número da Steam, pede à API o formulário preenchido (POST /games/steam-import:
título, gênero, desenvolvedora, data, descrição em português, capa e fotos) e cadastra o
jogo (POST /games).

Antes de cadastrar, o script lê o catálogo atual (só leitura) e compara:
  =  já existe (mesmo número da Steam, ou mesmo nome ignorando maiúsculas, acentos,
     ™/® e pontuação: "Overcooked 2" = "Overcooked! 2"): é pulado;
  ~  nome parecido com um jogo do catálogo ("Sea of Thieves" e "Sea of Thieves: 2026
     Edition"): pode ser o mesmo jogo ou outro ("Portal" e "Portal 2"). Confira na
     simulação e ponha # na frente da linha no catalogo_steam.txt se não quiser;
  +  novo: é cadastrado.

Simulação (não pede senha, não cadastra nada; rode antes):
    .venv\\Scripts\\python scripts\\import_steam_games.py --simular --base-url https://gamestar-api.onrender.com

Importação de verdade (pede a senha do admin na hora, sem mostrar na tela):
    .venv\\Scripts\\python scripts\\import_steam_games.py --email SEU_EMAIL --base-url https://gamestar-api.onrender.com

Opções: --file (outra lista), --limit N (só os N primeiros), --delay (segundos entre jogos;
a Steam limita consultas por minuto).
"""

import argparse
import getpass
import re
import sys
import time
import unicodedata
from pathlib import Path
from typing import Any

import httpx

DEFAULT_FILE = Path(__file__).resolve().parent / "catalogo_steam.txt"
API = "/api/v1"
PAGE_SIZE = 100  # máximo da rota GET /games
STEAM_BUSY_RETRIES = 3
STEAM_BUSY_WAIT = 60  # a Steam recusa consultas demais seguidas: espera e tenta de novo

ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6", "vii": "7", "viii": "8"}
# Palavras que não contam para dizer que dois nomes são parecidos
STOPWORDS = {"the", "of", "a", "an", "and", "de", "do", "da", "o", "e", "edition", "edicao"}
SIMILAR_SHARE = 0.6  # parte das palavras importantes em comum para avisar "parecido"


# ── Comparação de nomes ───────────────────────────────────


def _tokens(title: str) -> list[str]:
    # ™/®/© saem antes: a normalização transformaria "™" em "TM" colado na palavra
    text = re.sub(r"[™®©]", "", title)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    text = re.sub(r"['’`]", "", text)  # "Marvel's" = "marvels"
    words = re.sub(r"[^a-z0-9]+", " ", text).split()
    return [ROMAN.get(w, w) for w in words]


def normalize_title(title: str) -> str:
    """Nome comparável: sem maiúsculas, acentos, ™/®, pontuação; II = 2."""
    return " ".join(_tokens(title))


def _contains(longer: list[str], shorter: list[str]) -> bool:
    size = len(shorter)
    return size > 0 and any(longer[i : i + size] == shorter for i in range(len(longer) - size + 1))


def _similar(a: list[str], b: list[str]) -> bool:
    if _contains(a, b) or _contains(b, a):
        return True
    key_a = {w for w in a if w not in STOPWORDS}
    key_b = {w for w in b if w not in STOPWORDS}
    if not key_a or not key_b:
        return False
    return len(key_a & key_b) / len(key_a | key_b) >= SIMILAR_SHARE


class Catalog:
    """Jogos que já estão no catálogo, para comparar com a lista."""

    def __init__(self, games: list[dict[str, Any]]) -> None:
        self.by_id: dict[int, str] = {}
        self.by_name: dict[str, str] = {}
        self.entries: list[tuple[list[str], str]] = []
        for game in games:
            self.add(game["title"], game.get("steam_app_id"))

    @property
    def size(self) -> int:
        return len(self.entries)

    def add(self, title: str, steam_app_id: int | None) -> None:
        if steam_app_id:
            self.by_id[int(steam_app_id)] = title
        self.by_name.setdefault(normalize_title(title), title)
        self.entries.append((_tokens(title), title))


def classify(app_id: int, name: str, catalog: Catalog) -> tuple[str, str]:
    """("existe" | "parecido" | "novo", nome do jogo do catálogo que bateu)."""
    if app_id in catalog.by_id:
        return "existe", catalog.by_id[app_id]
    same_name = catalog.by_name.get(normalize_title(name))
    if same_name is not None:
        return "existe", same_name
    words = _tokens(name)
    for other_words, other_title in catalog.entries:
        if _similar(words, other_words):
            return "parecido", other_title
    return "novo", ""


def fetch_catalog(client: httpx.Client) -> Catalog:
    """Lê o catálogo inteiro pela rota pública (só leitura, sem login)."""
    games: list[dict[str, Any]] = []
    while True:
        resp = client.get(f"{API}/games", params={"limit": PAGE_SIZE, "skip": len(games)})
        resp.raise_for_status()
        page = resp.json()
        games.extend(page)
        if len(page) < PAGE_SIZE:
            return Catalog(games)


def simulate(
    wanted: list[tuple[int, str]], catalog: Catalog
) -> dict[str, list[tuple[int, str, str]]]:
    report: dict[str, list[tuple[int, str, str]]] = {"existe": [], "parecido": [], "novo": []}
    for app_id, name in wanted:
        result, match = classify(app_id, name, catalog)
        report[result].append((app_id, name, match))
    return report


def print_simulation(report: dict[str, list[tuple[int, str, str]]], catalog_size: int) -> None:
    print(f"Catálogo atual: {catalog_size} jogos (nada foi cadastrado: é só uma simulação)\n")
    print(f"= JÁ EXISTEM, seriam pulados ({len(report['existe'])}):")
    for app_id, name, match in report["existe"]:
        print(f"    {app_id:<9} {name}   (no catálogo: {match})")
    print(f"\n~ NOME PARECIDO, confira ({len(report['parecido'])}):")
    for app_id, name, match in report["parecido"]:
        print(f"    {app_id:<9} {name}   ~   {match}")
    print(f"\n+ NOVOS, seriam cadastrados ({len(report['novo'])}):")
    for app_id, name, _ in report["novo"]:
        print(f"    {app_id:<9} {name}")
    print(
        '\nSe algum "parecido" for o mesmo jogo, ponha # na frente da linha dele em '
        "scripts/catalogo_steam.txt e rode a simulação de novo."
    )


# ── Importação ────────────────────────────────────────────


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
        steam_busy = draft.status_code == 400 and "unavailable" in draft.text
        if steam_busy and attempt < STEAM_BUSY_RETRIES:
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


def read_password(email: str) -> str:
    if sys.stdin.isatty():
        return getpass.getpass(f"Senha do admin {email}: ")
    # senha vinda de um pipe (automação): no Windows o getpass só lê do teclado
    return sys.stdin.readline().rstrip("\n")


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--simular", action="store_true", help="só compara, não cadastra")
    parser.add_argument("--email", help="e-mail da conta admin (não precisa com --simular)")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--file", type=Path, default=DEFAULT_FILE)
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--delay", type=float, default=2.0)
    args = parser.parse_args()
    if not args.simular and not args.email:
        parser.error("informe --email (ou use --simular)")

    games = read_ids(args.file)[: args.limit]
    password = None if args.simular else read_password(args.email)
    print(f"API: {args.base_url}  |  jogos na lista: {len(games)}")

    # timeout alto: no Render grátis a primeira chamada pode levar 1 minuto (API acordando)
    with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=120) as client:
        catalog = fetch_catalog(client)
        if args.simular:
            print_simulation(simulate(games, catalog), catalog.size)
            return

        assert password is not None
        login(client, args.email, password)
        counts = {"novo": 0, "existe": 0, "erro": 0}
        errors: list[str] = []
        for n, (app_id, name) in enumerate(games, 1):
            known, match = classify(app_id, name, catalog)
            if known == "existe":
                counts["existe"] += 1
                print(f"[{n}/{len(games)}] = {app_id} {name}  (já existe: {match})", flush=True)
                continue
            result, detail = import_one(client, app_id)
            counts[result] += 1
            mark = {"novo": "+", "existe": "=", "erro": "!"}[result]
            extra = detail if result == "erro" else ""
            if result == "novo":
                catalog.add(detail, app_id)
                if known == "parecido":
                    extra = f"(parecido com {match})"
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
