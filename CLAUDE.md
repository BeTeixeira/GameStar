# GameStar: guia para agentes de IA

Catálogo e avaliações de jogos. Monorepo com a API em FastAPI e o app em Expo.
Este arquivo descreve como o projeto é organizado e como trabalhamos nele. Siga o
padrão que já existe: quando houver dúvida, copie o jeito de um arquivo vizinho.

## Comunicação

- Responda sempre em **português (pt-BR)**, em linguagem simples. Quem pede nem
  sempre é desenvolvedor: explique o efeito para o usuário do app, não só o código.
- Antes de implementar algo novo, procure se já existe (tela, rota, componente).
  Muitas vezes falta só ligar uma peça que já está pronta.
- Diga se a mudança sai como **EAS Update** (só JavaScript) ou se precisa de **APK
  novo** (mudança nativa), e se precisa de **deploy no Render** (mudança na API).

## Estrutura de pastas

```
backend/                 API FastAPI (Python 3.11+)
  main.py                cria o app, registra rotas e os handlers de erro
  app/api/dependencies.py  injeção: repositórios → services → *Dep para as rotas
  app/api/v1/endpoints/  uma rota por recurso (friends.py, games.py, users.py...)
  app/core/              config, segurança (JWT/bcrypt), logging, rate limit
  app/domain/models/     modelos SQLAlchemy (um arquivo por tabela)
  app/domain/schemas/    schemas Pydantic de entrada e saída
  app/domain/interfaces/ repositórios abstratos (ABC)
  app/infrastructure/    banco, storage (Supabase), push, exceções de domínio
  app/infrastructure/repositories/  implementação dos repositórios
  app/services/          regras de negócio (um service por domínio)
  migrations/versions/   migrações Alembic
  tests/unit/            testes de unidade
  tests/integration/     testes pela API HTTP (helpers.py tem os atalhos)
  scripts/               scripts de manutenção (admin, senha, seed)
mobile/                  App Expo SDK 57 + Expo Router
  app.json, eas.json     configuração do app e dos builds
  src/app/               telas (rotas por arquivo, nomes em português: perfil.tsx, jogo/[id].tsx)
  src/components/        componentes reutilizáveis (PascalCase.tsx, um por arquivo)
  src/context/           estado global (AuthContext, GamesContext...)
  src/services/          api.ts (cliente HTTP), sessão, preferências, monitoramento
  src/types/index.ts     tipos do app, tipos da API (Api*) e os mapeadores mapApi*
  src/theme/             cores (colors.ts) e useAppTheme
  src/utils/             utilidades (confirm.ts, errors.ts)
  src/data/              dados estáticos (badges, loja)
docs/                    deploy (deploy-render.md) e specs/planos em docs/superpowers/
```

Coloque arquivos novos na pasta da camada certa. Não crie pastas novas sem motivo.

## Backend: perfil do código

**Camadas.** A rota recebe e responde, o service decide, o repositório fala com o banco.

- **Rotas** (`endpoints/`): sem regra de negócio. Recebem o schema, chamam o
  service via `*ServiceDep`/`CurrentUser` de `dependencies.py` e montam o schema de
  resposta. `router = APIRouter(prefix="/recurso", tags=["recurso"])`.
- **Services** (`services/`): toda regra de negócio. Recebem repositórios abstratos
  no `__init__` (`self._repo`, `self._users`). Não importam SQLAlchemy nem FastAPI.
- **Erros**: o service lança `NotFoundError`, `BadRequestError`, `ConflictError` ou
  `ForbiddenError` (`app/infrastructure/exceptions.py`); os handlers em `main.py`
  transformam em 404/400/409/403. Não lance `HTTPException` dentro do service.
- **Repositórios**: interface em `domain/interfaces/` (ABC com `@abstractmethod`) e
  implementação em `infrastructure/repositories/`. Só eles fazem consultas.
- **Schemas** Pydantic separados por uso: `XCreate`, `XUpdate` (campos opcionais),
  `XResponse`. Limites com `Field(..., max_length=...)` e constantes em MAIÚSCULAS.
  Campos de moderação ficam escondidos para quem não modera (veja `PublicProfile.for_viewer`).
- **Modelo novo ou coluna nova** → migração Alembic em `migrations/versions/`, com
  `batch_alter_table` (compatível com SQLite) e `server_default` em colunas não nulas.
  Teste `upgrade`, `downgrade` e `upgrade` de novo antes de abrir o PR.

**Estilo.**

- Nomes de código em **inglês**; comentários e docstrings em **português**, curtos,
  explicando o porquê.
- Mensagens de erro da API em inglês. Quando o usuário precisa ler o erro, o app
  mostra um texto próprio em português (veja `mobile/src/utils/errors.ts`).
- Tipagem em tudo (`mypy --strict`), `uuid.UUID` para ids, `async`/`await` em todo I/O.
- Ruff: linha de 100 colunas, imports ordenados.

**Testes (TDD).** Escreva o teste primeiro, veja falhar pelo motivo certo, depois
implemente.

- Teste novo de API vai em `tests/integration/test_<assunto>.py`, usando
  `register_and_login`, `make_admin`, `make_moderator` etc. de `helpers.py`.
- Os testes rodam em SQLite em memória, sem rede:

```bash
cd backend
SECRET_KEY=test DATABASE_URL=sqlite+aiosqlite:///:memory: python -m pytest -q
```

Rode a suíte inteira antes de cada PR e informe o número de testes passando.

## Mobile: perfil do código

- **Telas** em `src/app/` com nomes em português (rota = nome do arquivo). Telas com
  parâmetro usam `[id].tsx` e `useLocalSearchParams`.
- **Componentes** em `src/components/`, um por arquivo, `export default function`,
  props tipadas com `type Props = {...}` e estilos em `StyleSheet.create` no fim do arquivo.
- **Cores** sempre de `useAppTheme().colors` (nada de cor fixa, exceto `#FFFFFF`
  sobre botão de destaque).
- **API**: só pelo `api` de `src/services/api.ts` (`api.get/post/patch/delete`) e
  `mediaUrl()` para imagens que vêm do servidor. Tipos da resposta como `ApiX` em
  `src/types/index.ts`, convertidos para o tipo do app com `mapApiX`.
  Campo novo da API entra opcional no tipo (`campo?: tipo`) para o app funcionar
  com a API antiga.
- **Imagens** com `expo-image` (`contentFit`), não o `Image` do React Native.
- **Textos da interface** em português. Marque blocos de texto com
  `{/* TEXTO EDITÁVEL */}` para quem for ajustar o texto depois.
- **Confirmações** com `confirmAction` de `src/utils/confirm.ts`.
- **Preferências do aparelho** (ex.: modo de exibição) em `src/services/preferences.ts`.
- **Android**: texto em pill/tag/aba usa `maxFontSizeMultiplier={1.3}` e um pouco de
  `paddingVertical` para a fonte não cortar; `ScrollView` horizontal acima de lista
  com `flex: 1` precisa de `flexShrink: 0`.

Antes de cada PR: `cd mobile && npx tsc --noEmit` precisa passar limpo.

## Git e publicação

- Nunca trabalhe direto na `main`. Crie uma branch: `feat/<assunto-em-portugues>`
  ou `fix/<assunto>` (ex.: `feat/perfil-amizade`, `fix/pills-encolhendo`).
- Commits em inglês, no formato Conventional Commits:
  `feat: banner and friend request button on public profiles`.
- PR com título em português, explicando o que muda para o usuário, os testes
  rodados e os passos de publicação.
- **Merge, deploy, EAS Update e build só com a aprovação explícita do usuário**, a
  cada vez. Aprovação anterior não vale para a próxima entrega.

**Como publicar (depois do merge, com aprovação):**

| O que mudou | O que fazer |
|---|---|
| Backend | Render → serviço `gamestar-api` → **Manual Deploy → Deploy latest commit**. As migrações rodam sozinhas no start. A API fica fora 1 a 2 min. Confirme em `/health/db`. |
| Só JavaScript do app | `cd mobile && npx eas update --channel preview --environment preview --platform android --message "..." --non-interactive` |
| Nativo (plugin, lib nativa, `app.json`) | APK novo: `npx eas build --profile preview --platform android`. O `runtimeVersion` é por fingerprint: se o fingerprint mudar, o update antigo não chega no APK antigo. |

No celular, o update chega fechando e abrindo o app duas vezes.

## Versionamento do app

Cada APK novo tem uma release no GitHub com o APK anexado. Assim quem testa sabe qual
versão tem e onde baixar.

- **Versão** (`version` em `mobile/app.json`, ex.: `0.2.0-beta`): é o nome que aparece
  para o usuário. Suba a versão só num APK novo, nunca sozinha nem num EAS Update. Ela entra
  no fingerprint: trocar a versão depois do build faz o APK que acabou de sair parar de
  receber updates. A mudança vai num PR antes do build.
  - Minor (`0.2.0` → `0.3.0`): APK com funcionalidades novas.
  - Patch (`0.2.0` → `0.2.1`): APK só com correções.
  - O sufixo `-beta` fica até a primeira versão nas lojas.
- **versionCode**: não mexa. O EAS guarda o número e soma 1 a cada build
  (`appVersionSource: remote` e `autoIncrement` no `eas.json`).
- **Release no GitHub**, depois que o build termina (com aprovação, como o build):
  1. Confira se o `runtimeVersion` do build bate com o fingerprint da `main`
     (`npx expo-updates fingerprint:generate --platform android`).
  2. Baixe o APK do EAS como `gamestar-<versão>.apk` e crie a release:
     `gh release create app-v<versão> gamestar-<versão>.apk --target <sha completo do commit> --title "GameStar <versão sem -beta> (beta)" --notes-file notas.md --prerelease`.
  3. Notas em português, para quem usa o app: **Novidades**, **Correções** e **Como
     atualizar**. Liste os PRs mergeados desde a release anterior
     (`git log app-v<anterior>..HEAD --merges`). Avise quando o APK traz biblioteca nativa
     nova: os updates seguintes só chegam a quem instalar esse APK.
- **Mais de um APK na mesma versão** (ex.: um build corrigindo outro, sem subir a versão):
  troque o APK da release que já existe (`gh release upload app-v<versão> <apk> --clobber`)
  e acrescente nas notas o que mudou.
- **EAS Update** não ganha release nem muda a versão: só o `--message` explica o que mudou.
- O backend não tem versão própria: o deploy no Render é sempre o último commit da `main`.

## Infraestrutura

- **API**: Render (plano Free, Virginia), `https://gamestar-api.onrender.com`.
  Dorme após inatividade; o primeiro acesso demora.
- **Banco e imagens**: Supabase (Postgres via session pooler, bucket público
  `profile-images`). O projeto pausa após 7 dias sem uso.
- **Monitor**: UptimeRobot em `/health/db`, hoje pausado.
- Detalhes em `docs/deploy-render.md`.

## Segurança

- Nunca digite, grave ou mostre senhas, chaves ou tokens. Quem coloca segredos no
  Render/Supabase é o usuário. `.env` nunca entra no Git.
- Integração com API externa (loja, banco de jogos): siga o padrão do `AGENTS.md`,
  que usa a importação da Steam como modelo e define onde ficam as chaves.
- Para trocar a senha de alguém, use `backend/scripts/reset_password.py`: o próprio
  usuário digita a senha e o script gera o `UPDATE` com o hash para o SQL Editor.
- Promover admin: `UPDATE users SET role = 'admin' WHERE email = '...';` no SQL
  Editor do Supabase, só quando o usuário pedir.
- Não force push nem reescreva o histórico.
