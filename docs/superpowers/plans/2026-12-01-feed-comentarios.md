# Feed de comentários Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aba Feed com um comentário por tela, sorteado por semente na API, com recomeço ao acabar e convites opcionais para avaliar.

**Architecture:** `GET /api/v1/feed` → `FeedService` (embaralha ids com a semente, intercala convites) → `ReviewRepository`/`GameRepository`. App: tela `src/app/feed.tsx` com FlatList paginada vertical e cartões próprios.

**Tech Stack:** FastAPI, SQLAlchemy, pytest; Expo Router, expo-image, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-01-feed-comentarios-design.md`

## Global Constraints

- `FEED_PAGE_SIZE = 10`; convite depois do 5º e do 10º comentário; um convite no fim da última página.
- Elegível: `body` com texto (não só espaços), autor `is_active`, autor ≠ quem vê.
- Mesma semente + mesma página → mesma resposta; páginas da mesma semente nunca repetem comentário.
- Textos da interface em pt-BR marcados `TEXTO EDITÁVEL`; cores de `useAppTheme`.

## Review Focus

- Nenhum comentário elegível → `items` vazio (ou só convites se ligados), `has_more: false`; app mostra estado vazio, não trava.
- Usuário já avaliou todos os jogos → nenhum convite, sem erro.
- `seed` ausente/negativo → 422; `page` além do fim → vazio.
- Comentário de conta banida depois da semente → some na próxima página sem quebrar.
- Tela com altura variável (teclado, barra do Android) → cada item ocupa exatamente a área visível.

---

### Task 1: API do feed

**Files:** Create `app/services/feed_service.py`, `app/domain/schemas/feed.py`, `app/api/v1/endpoints/feed.py`; Modify review/game repositórios (interface + implementação), `app/domain/schemas/review.py` (`avatar_url`), `app/api/v1/endpoints/reviews.py` (`to_review_response`), `app/api/dependencies.py`, `app/api/v1/router.py`, `app/services/__init__.py`; Test `tests/integration/test_feed.py`.

**Interfaces — Produces:**
- Repo de reviews: `list_feed_ids(exclude_user_id) -> list[uuid.UUID]`, `get_many(ids) -> list[Review]`.
- Repo de jogos: `list_unreviewed(user_id) -> list[tuple[Game, int]]` (jogo, nº de comentários).
- `FeedService.get_page(viewer_id, seed: int, page: int, invites: bool) -> FeedPage`.
- `GET /api/v1/feed?seed=<int ≥0>&page=<int ≥0>&invites=<bool, padrão true>` (logado) → `FeedPage {items: list[FeedItem], has_more: bool}`; `FeedItem {kind: "review"|"invite", review?: ReviewResponse, game?: FeedInviteGame{id,title,cover_image_url,review_count}}`.

- [ ] Testes: exclui próprio/sem texto/banido; mesma semente estável e páginas sem repetição cobrem todos; sementes diferentes mudam a ordem (com 12+ comentários); convites nas posições certas e jogo sem comentário primeiro; `invites=false` sem convites; jogo já avaliado nunca é convite; anônimo → 401; `avatar_url` presente.
- [ ] Ver falhar; implementar; suíte inteira; commit.

### Task 2: Tela e aba

**Files:** Create `src/app/feed.tsx`, `src/components/feed/FeedReviewCard.tsx`, `src/components/feed/FeedInviteCard.tsx`, `src/components/feed/FeedEndCard.tsx`; Modify `src/components/BottomTabs.tsx`, `src/services/preferences.ts` (`loadFeedInvites`/`saveFeedInvites`, chave `gamestar.feed.invites`), `src/types/index.ts` (`ApiReview.avatar_url?`, `ApiFeedPage`, `ApiFeedItem`).

- [ ] FlatList vertical `pagingEnabled`, altura do item = altura medida por `onLayout`; carrega a próxima página a 3 itens do fim; ao `has_more: false` insere o cartão de fim e continua com nova semente.
- [ ] Cartões conforme o design; interruptor "Convites" no topo reinicia o feed.
- [ ] `npx tsc --noEmit` limpo; commit.
