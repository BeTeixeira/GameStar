# Importar jogo do IGDB pelo app (admin): design

Rascunho para aprovação (2026-12-08). Segue o `AGENTS.md` e copia a importação da Steam
(`2026-12-01-importar-jogo-steam-design.md`).

## Por quê

A importação da Steam só traz jogos que estão na Steam. Exclusivos de PlayStation, Xbox
e Nintendo (God of War Ragnarök no lançamento, Zelda, Halo antigos…) precisam ser
digitados à mão. O IGDB é um banco de dados de jogos de todas as plataformas, com API
oficial e gratuita para uso não comercial.

## O que é

No formulário "Novo jogo" do admin, um bloco **"Importar do IGDB"**:

1. O admin digita o nome do jogo (ou cola o link `igdb.com/games/<slug>` ou o número).
2. Aparece uma lista curta de resultados (capa, nome, ano, plataformas).
3. Tocando num resultado, o formulário vem preenchido. Nada é salvo até o admin tocar
   em **Cadastrar jogo**.

O que é preenchido:

| Campo nosso | Vem do IGDB |
|---|---|
| Título | `name` (sem ™®©) |
| Gênero | `genres.name`, traduzidos para os nomes que o catálogo já usa (tabela abaixo) |
| Desenvolvedora | primeira empresa de `involved_companies` com `developer = true` |
| Data de lançamento | `first_release_date` (Unix) |
| Sinopse | em português pela Steam, quando o jogo também está na Steam; senão `summary` do IGDB (em inglês) |
| Capa | `cover.image_id` → `https://images.igdb.com/igdb/image/upload/t_cover_big_2x/{id}.jpg` (528x748) |
| Fotos | `screenshots.image_id` → `t_1080p`, até 20 |
| `igdb_id` (novo) | `id` |
| `steam_app_id` | `external_games` com fonte Steam, quando houver |

### Decisões propostas (aprovar ou trocar)

1. **Sinopse:** o IGDB só tem sinopse em inglês. Se o jogo tem número da Steam, a
   importação busca a sinopse em português pela Steam (reaproveita o cliente que já
   existe). Senão, vem em inglês e o formulário mostra o aviso "Sinopse em inglês:
   traduza antes de salvar".
2. **Gêneros traduzidos** para os do catálogo, para os filtros continuarem funcionando:

   | IGDB | Catálogo |
   |---|---|
   | Shooter, Fighting, Platform, Hack and slash/Beat 'em up, Arcade | Ação |
   | Adventure, Point-and-click, Visual Novel | Aventura |
   | Role-playing (RPG) | RPG |
   | Strategy, Real Time Strategy (RTS), Turn-based strategy (TBS), Tactical, MOBA | Estratégia |
   | Simulator | Simulação |
   | Racing | Corrida |
   | Sport | Esportes |
   | Indie | Indie |
   | Puzzle, Quiz/Trivia, Card & Board Game, Pinball, Music | Casual |

   Gênero sem tradução fica de fora. Sem repetir (Shooter + Fighting = só "Ação").
   A lista exata de nomes é conferida com a resposta real de `/v4/genres` na implementação.
3. **Foco:** busca por nome é o jeito principal (quase ninguém tem o link do IGDB à mão).
   A busca mostra só jogos completos (jogo principal, remake, remaster, port, versão
   expandida); DLC, pacote, mod e temporada ficam de fora.

## Não é

- Conquistas, plataformas, notas do IGDB ou vídeos (o catálogo não tem esses campos).
- Importação em massa pelo IGDB (dá para copiar o script da Steam depois, se precisar).
- Atualizar jogos que já estão no catálogo.
- Nenhuma mudança para usuários comuns.

## Como

### Fonte e limites (documentação oficial: https://api-docs.igdb.com/)

- Conta: app registrado no console da Twitch (`Confidential`, redirect `http://localhost`).
- Token: `POST https://id.twitch.tv/oauth2/token` com `client_id`, `client_secret` e
  `grant_type=client_credentials`, enviados **no corpo** (form), não no endereço.
  Resposta: `access_token` e `expires_in` (cerca de 64 dias).
- Consultas: `POST https://api.igdb.com/v4/<endpoint>` com o texto da consulta no corpo
  e os cabeçalhos `Client-ID` e `Authorization: Bearer <token>`.
- Limite: 4 consultas por segundo e até 8 abertas; acima disso, HTTP 429.
  Máximo de 500 itens por consulta (padrão 10).
- Licença: grátis para uso não comercial (Twitch Developer Service Agreement). Se o
  GameStar passar a cobrar, é preciso pedir parceria (partner@igdb.com).
- Campos `category` e `status` do jogo estão obsoletos: usar `game_type` e
  `external_game_source`.

### Consultas usadas

- Busca (1 consulta):
  `search "<texto>"; fields name, first_release_date, cover.image_id,
  platforms.abbreviation, game_type.type; limit 10;`
- Jogo escolhido (1 consulta, com tudo de uma vez):
  `fields name, summary, first_release_date, genres.name, involved_companies.developer,
  involved_companies.company.name, cover.image_id, screenshots.image_id,
  external_games.uid, external_games.external_game_source, game_type.type;
  where id = <id>;`
- Sinopse em português: o `SteamStore` que já existe, só quando houver número da Steam.

### Backend (uma peça por camada, como a Steam)

- `app/core/config.py`: `igdb_client_id` e `igdb_client_secret`, vazios por padrão.
  Sem eles, a importação responde `400 "IGDB import is not configured."` e o resto da
  API sobe normalmente.
- `domain/interfaces/igdb_store.py`: `AbstractIgdbStore` com `search(text)` e
  `get_game(id)`; devolvem `None`/lista vazia quando não acham; `IgdbUnavailableError`
  quando a fonte não responde.
- `infrastructure/igdb_store.py`: `IgdbStore` com `httpx.AsyncClient`, token só em
  memória, renovado 5 minutos antes de vencer ou depois de um 401 (tenta de novo uma
  vez). Nunca registra chave, token nem cabeçalhos.
- `services/igdb_import_service.py`: entende a entrada (nome, link ou número), confere
  duplicata pelo `igdb_id` antes da rede, busca, recusa o que não é jogo completo,
  traduz (título, gêneros, data, imagens, sinopse), confere duplicata pelo
  `steam_app_id` e pelo título, devolve o rascunho. Limpa HTML e corta tamanhos.
- `domain/schemas/igdb_import.py`: `IgdbImportRequest` (`url`, até 500) e
  `IgdbSearchResult` (id, título, ano, capa, plataformas).
- Rotas só para admin: `GET /games/igdb-search?q=` e `POST /games/igdb-import`.
- Banco: `Game.igdb_id: int | None` (único, com índice) + migração Alembic
  (`batch_alter_table`; upgrade, downgrade, upgrade). `GameCreate`, `GameUpdate` e
  `GameResponse` ganham o campo.
  Com Steam e IGDB, ainda é uma coluna por fonte; se vier uma terceira fonte, trocar por
  `external_source` + `external_id`.

### App

- `admin/jogo.tsx`: bloco "Importar do IGDB" abaixo do da Steam, só em "Novo jogo".
  Campo de busca, lista de resultados, preenche o formulário, aviso de sinopse em inglês.
- Erros em português: não encontrado (404), já no catálogo (409), IGDB não respondeu ou
  não configurado (400).
- O app só fala com a nossa API.

### Testes (sem rede e sem chave)

- Unidade do service com `AsyncMock` do contrato e um exemplo **real** de resposta do
  IGDB copiado com data: busca, link, número, entrada inválida, duplicata por
  `igdb_id`/`steam_app_id`/título, jogo ausente, DLC recusada, fonte fora do ar, sem
  chave, cada tradução (gêneros, data, imagens, sinopse PT/EN).
- Cliente com `httpx.MockTransport`: token, renovação, 401, 429, 500, JSON inválido, e
  que o segredo não vai no endereço.
- Integração com `dependency_overrides`: admin importa, usuário comum recebe 403.
- Suíte inteira, `mypy --strict`, ruff e `npx tsc --noEmit` antes do PR.

## Publicação

1. O usuário cadastra `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET` no `backend/.env` (teste
   local) e no painel do Render. Só os nomes entram em `docs/deploy-render.md`.
2. Deploy no Render (API e migração da coluna `igdb_id`).
3. EAS Update (tela do admin, só JavaScript). Sem APK novo.
