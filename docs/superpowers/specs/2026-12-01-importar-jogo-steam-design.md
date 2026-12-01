# Importar jogo da Steam pelo app (admin) — design

Aprovado pelo usuário em 2026-12-01.

## Por quê

Adicionar jogo hoje exige preencher título, gênero, desenvolvedora, data, URL da capa
e sinopse à mão, e o formulário não mexe nas fotos. Os 303 jogos do catálogo vieram da
Steam por script; o admin precisa do mesmo atalho dentro do app.

## O que é

No formulário "Novo jogo" do admin, um campo "Importar da Steam": cola o link da página
do jogo (ou só o número), toca em importar e o formulário vem preenchido. Nada é salvo
até o admin tocar em Salvar.

- Puxa: título (sem ™®©), gêneros da Steam no formato do catálogo (`"Ação, RPG"`, até 100
  caracteres), primeira desenvolvedora, data de lançamento, sinopse curta em pt-BR,
  capa vertical 2:3 (`library_capsule`, cai para `header`) e até 20 fotos (1920x1080).
- Link aceito: `store.steampowered.com/app/<id>/...`, `steamcommunity.com/app/<id>` ou o número.
- Jogo repetido: guarda o número da Steam (`steam_app_id`) no jogo. A importação avisa se
  o número já existe no catálogo, ou, para jogos antigos sem número, se o título já existe.
- O formulário do admin passa a mostrar as fotos com um X para tirar cada uma.

## Não é

- Busca por nome dentro do app (fica para depois).
- Importar em massa, atualizar jogos existentes pela Steam.
- Nenhuma mudança para usuários comuns.

## Abordagens

1. **A API busca na Steam (escolhida).** Rota de admin `POST /api/v1/games/steam-import`
   devolve um rascunho. O app não fala com a Steam, a lógica fica testável e o celular
   não depende de CORS/limites da Steam.
2. O app busca direto na Steam: sem deploy, mas duplica lógica no cliente, não funciona
   na versão web (CORS) e não dá para testar com pytest.
3. Salvar direto ao importar: mais rápido, mas o admin não confere antes; descartado.

## Como

- Backend
  - `Game.steam_app_id: int | None`, único, com migração Alembic (`batch_alter_table`).
    `GameCreate`/`GameUpdate`/`GameResponse` ganham o campo.
  - Interface `AbstractSteamStore` em `domain/interfaces/` e implementação httpx em
    `infrastructure/steam_store.py` (IStoreBrowseService/GetItems para nome, descrição,
    desenvolvedora, data e capa; appdetails para gêneros e fotos; `l=brazilian`, `cc=br`).
  - `SteamImportService` em `services/`: extrai o número do link, chama a Steam, monta o
    rascunho, verifica repetido. Erros: link inválido → 400; jogo não encontrado na Steam
    → 404; já no catálogo → 409 com o id do jogo; Steam fora do ar → 400 com aviso.
  - Testes com um `FakeSteamStore` (sem rede).
- App
  - `admin/jogo.tsx`: campo de importação no topo (só em "Novo jogo"), preenche os campos,
    prévia da capa, lista de fotos com X, envia `screenshots` e `steam_app_id` ao salvar.
- Publicação: deploy no Render (migração roda no start) + EAS Update. Sem APK novo.

## Fica com quem constrói

- Mensagens e layout exatos, seguindo o design system atual.
- Preencher `steam_app_id` dos 303 jogos existentes: SQL opcional a partir dos dados da
  importação, rodado no Supabase só com aprovação.
