# Importar jogo da Steam (admin) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin cola o link da Steam no formulário "Novo jogo" e recebe o formulário preenchido (dados, capa, fotos) para conferir e salvar.

**Architecture:** Rota de admin `POST /api/v1/games/steam-import` → `SteamImportService` → `AbstractSteamStore` (httpx em produção, fake nos testes). Devolve um rascunho sem salvar. `Game.steam_app_id` detecta repetidos. O app preenche o formulário e envia `screenshots` + `steam_app_id` no POST que já existe.

**Tech Stack:** FastAPI, SQLAlchemy, Alembic, httpx, pytest; Expo Router + TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-01-importar-jogo-steam-design.md`

## Global Constraints

- Nomes de código em inglês; comentários e textos da interface em pt-BR; erros da API em inglês.
- Steam: `IStoreBrowseService/GetItems/v1` (`language: brazilian`, `country_code: BR`, assets + basic_info + release) e `store.steampowered.com/api/appdetails?appids=<id>&cc=br&l=brazilian`. Capa: `https://shared.fastly.steamstatic.com/store_item_assets/` + `asset_url_format` com `library_capsule` (senão `header`).
- Gênero: descrições da Steam unidas por `", "` até 100 caracteres. Título sem `™®©`, até 200. Fotos: `path_full` sem query, no máximo `MAX_SCREENSHOTS` (20).
- Testes nunca acessam a rede.

## Review Focus

- Link com parâmetros/sufixos (`?l=english`, `/agecheck/app/<id>/`, `steamcommunity.com/app/<id>`) → extrai o número.
- Steam fora do ar ou demorando (timeout 10 s) → 400 "Steam is unavailable", nunca 500.
- App que não é jogo / não existe (`success: false`) → 404.
- Jogo antigo sem `steam_app_id` com mesmo título (maiúsculas diferentes) → 409.
- Sinopse com HTML/entidades (`&quot;`) → texto limpo.

---

### Task 1: `steam_app_id` no jogo

**Files:** Modify `app/domain/models/game.py`, `app/domain/schemas/game.py`, `app/domain/interfaces/game_repository.py`, `app/infrastructure/repositories/game_repository.py`; Create `migrations/versions/d8e2f3a4b5c6_game_steam_app_id.py`; Test `tests/integration/test_game_steam_app_id.py`.

**Interfaces — Produces:** `Game.steam_app_id: int | None` (unique, indexed); `GameCreate/GameUpdate.steam_app_id: int | None = Field(None, ge=1)`; `GameResponse.steam_app_id: int | None = None`; repo `get_by_steam_app_id(app_id: int) -> Game | None`, `get_by_title(title: str) -> Game | None` (case-insensitive).

- [ ] Test: POST com `steam_app_id=1145360` → resposta traz o número; segundo POST com o mesmo número → 409.
- [ ] Ver falhar; implementar (o service converte `IntegrityError` do número repetido em `ConflictError`); migração `batch_alter_table` + índice único; up/down/up em SQLite; testes passam; commit.

### Task 2: Leitura da Steam e montagem do rascunho

**Files:** Create `app/domain/interfaces/steam_store.py`, `app/infrastructure/steam_store.py`, `app/services/steam_import_service.py`, `app/domain/schemas/steam_import.py`; Test `tests/unit/test_steam_import_service.py`.

**Interfaces — Produces:**
- `parse_steam_app_id(value: str) -> int` (BadRequestError se não achar).
- `AbstractSteamStore.get_item(app_id) -> dict | None` (store_item do GetItems) e `get_details(app_id) -> dict | None` (data do appdetails); levanta `SteamUnavailableError` em falha de rede.
- `SteamImportRequest(url: str 1..500)`; `GameDraft` = campos de `GameCreate` + `steam_app_id: int`.
- `SteamImportService(store, games_repo).import_draft(value: str) -> GameDraft`.

- [ ] Testes (FakeSteamStore): links do Review Focus; rascunho com título limpo, gêneros unidos, data do `steam_release_date`, capa library_capsule, fotos sem query e cortadas em 20, sinopse sem HTML; `get_item` None → NotFoundError; `SteamUnavailableError` → BadRequestError; número já salvo → ConflictError; título igual → ConflictError.
- [ ] Ver falhar; implementar; passar; commit.

### Task 3: Rota de admin

**Files:** Modify `app/api/v1/endpoints/games.py`, `app/api/dependencies.py`, `app/services/__init__.py`; Test `tests/integration/test_steam_import.py`.

- [ ] Test: não-admin → 403; admin com fake (override de `get_steam_store`) → 200 com rascunho e nada salvo; repetido → 409.
- [ ] Ver falhar; `POST /games/steam-import` declarado antes de `/{game_id}`; passar; suíte inteira; commit.

### Task 4: Formulário do admin

**Files:** Modify `mobile/src/app/admin/jogo.tsx`, `mobile/src/types/index.ts` (`ApiGame.steam_app_id?`, `ApiGameDraft`).

- [ ] Bloco "Importar da Steam" só em "Novo jogo": campo + botão; preenche os campos, guarda `steamAppId` e `screenshots`; erros da API em português (409 "Esse jogo já está no catálogo.", 404 "Jogo não encontrado na Steam.", 400 link inválido/Steam fora).
- [ ] Capa com expo-image `contain`; fotos em fileira com X (também na edição); POST/PATCH enviam `screenshots` e `steam_app_id`.
- [ ] `npx tsc --noEmit` limpo; commit.
