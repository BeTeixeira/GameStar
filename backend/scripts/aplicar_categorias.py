"""Aplica a planilha aprovada de categorias e estilos nos jogos do catálogo.

Lê o CSV (colunas "Título", "Categoria", "Estilo 1", "Estilo 2", "Estilo 3"; separador ;),
acha cada jogo no catálogo pelo nome (ignorando maiúsculas, acentos, ™/® e pontuação) e
muda só a categoria e os estilos (PATCH /games/<id>). O gênero antigo não muda.

  ~  vai mudar;
  =  já está igual: pulado;
  ?  linha sem categoria nem estilo: pulada (ex.: jogos que ninguém classificou ainda);
  -  o jogo não está no app (ex.: da lista da Steam e ainda não importado): pulado;
  !  categoria ou estilo fora da lista oficial: nada é aplicado até corrigir.

Simulação (não pede senha, não muda nada; rode antes), de dentro da pasta backend e
tudo numa linha só:
    .venv\\Scripts\\python scripts\\aplicar_categorias.py --simular
        --arquivo "...\\classificacao.csv" --base-url https://gamestar-api.onrender.com

De verdade (pede a senha do admin na hora, sem mostrar na tela): troque --simular por
--email SEU_EMAIL, com o mesmo --arquivo e --base-url.

Depois de importar os jogos da lista da Steam, rode de novo para classificá-los também.
"""

import argparse
import csv
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import httpx

# Permite rodar como "python scripts/..." de dentro de backend/ (acha o pacote app)
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from import_steam_games import (  # noqa: E402
    API,
    PAGE_SIZE,
    login,
    normalize_title,
    read_password,
)

from app.domain.game_categories import (  # noqa: E402
    STYLE_CATEGORY,
    check_category,
    check_styles,
)

STYLE_COLUMNS = ("Estilo 1", "Estilo 2", "Estilo 3")
# "Ação (Action)" da planilha original = "Ação" do app
_ENGLISH_NAME = re.compile(r"\s*\([^)]*\)\s*$")


@dataclass
class Plan:
    changes: list[tuple[dict[str, Any], str, list[str]]] = field(default_factory=list)
    same: list[str] = field(default_factory=list)
    empty: list[str] = field(default_factory=list)
    missing: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter=";"))
    if rows and "Título" not in rows[0]:
        sys.exit("A planilha precisa da coluna 'Título' (separador ;).")
    return rows


def _category_and_styles(row: dict[str, str]) -> tuple[str | None, list[str]]:
    category = _ENGLISH_NAME.sub("", (row.get("Categoria") or "").strip()) or None
    styles = [s.strip() for c in STYLE_COLUMNS if (s := (row.get(c) or "").strip())]
    check_styles(styles)
    if category is None and styles:
        category = STYLE_CATEGORY[styles[0]]
    check_category(category)
    return category, styles


def plan_changes(rows: list[dict[str, str]], games: list[dict[str, Any]]) -> Plan:
    by_name = {normalize_title(g["title"]): g for g in games}
    plan = Plan()
    for row in rows:
        title = (row.get("Título") or "").strip()
        try:
            category, styles = _category_and_styles(row)
        except ValueError as exc:
            plan.errors.append(f"{title}: {exc}")
            continue
        if category is None:
            plan.empty.append(title)
            continue
        game = by_name.get(normalize_title(title))
        if game is None:
            plan.missing.append(title)
        elif game.get("category") == category and (game.get("styles") or []) == styles:
            plan.same.append(title)
        else:
            plan.changes.append((game, category, styles))
    return plan


def fetch_games(client: httpx.Client) -> list[dict[str, Any]]:
    """Lê o catálogo inteiro pela rota pública (só leitura, sem login)."""
    games: list[dict[str, Any]] = []
    while True:
        resp = client.get(f"{API}/games", params={"limit": PAGE_SIZE, "skip": len(games)})
        resp.raise_for_status()
        page = resp.json()
        games.extend(page)
        if len(page) < PAGE_SIZE:
            return games


def print_plan(plan: Plan) -> None:
    print(f"~ vão mudar: {len(plan.changes)}")
    for game, category, styles in plan.changes:
        print(f"    {game['title']}: {category} | {', '.join(styles) or '(sem estilo)'}")
    print(f"= já iguais: {len(plan.same)}")
    print(f"? sem categoria na planilha: {len(plan.empty)}")
    for title in plan.empty:
        print(f"    {title}")
    print(f"- não estão no app: {len(plan.missing)}")
    for title in plan.missing:
        print(f"    {title}")
    print(f"! com erro: {len(plan.errors)}")
    for line in plan.errors:
        print(f"    {line}")


def main() -> None:
    # nomes com letras gregas e afins quebravam o print no terminal do Windows
    sys.stdout.reconfigure(errors="replace")  # type: ignore[union-attr]
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--arquivo", type=Path, required=True, help="CSV aprovado")
    parser.add_argument("--simular", action="store_true", help="só mostra, não muda nada")
    parser.add_argument("--email", help="e-mail da conta admin (não precisa com --simular)")
    parser.add_argument("--base-url", default="http://localhost:8000")
    args = parser.parse_args()
    if not args.simular and not args.email:
        parser.error("informe --email (ou use --simular)")

    rows = read_rows(args.arquivo)
    password = None if args.simular else read_password(args.email)
    # timeout alto: no Render grátis a primeira chamada pode levar 1 minuto (API acordando)
    with httpx.Client(base_url=args.base_url.rstrip("/"), timeout=120) as client:
        plan = plan_changes(rows, fetch_games(client))
        print_plan(plan)
        if plan.errors:
            sys.exit("\nCorrija as linhas com erro na planilha e rode de novo.")
        if args.simular:
            print("\n(simulação: nada foi mudado)")
            return

        assert password is not None
        login(client, args.email, password)
        failed = 0
        for n, (game, category, styles) in enumerate(plan.changes, 1):
            resp = client.patch(
                f"{API}/games/{game['id']}", json={"category": category, "styles": styles}
            )
            ok = resp.status_code == 200
            failed += not ok
            detail = "" if ok else f"  ! {resp.status_code}: {resp.text[:200]}"
            print(f"[{n}/{len(plan.changes)}] {game['title']}{detail}", flush=True)
    print(f"\nMudados: {len(plan.changes) - failed}  |  falharam: {failed}")


if __name__ == "__main__":
    main()
