# GameStar: padrão para integrar APIs externas

Regras gerais do projeto (camadas, estilo, testes, Git, publicação) estão no
`CLAUDE.md`. Este arquivo trata só de **integrar uma API de fora** (loja ou banco de
dados de jogos: PlayStation, Xbox, Nintendo, IGDB, RAWG...). Ele complementa o
`CLAUDE.md` e não o substitui.

A referência é a importação da Steam. Antes de começar, leia estes arquivos e copie
o jeito deles:

| Peça | Arquivo da Steam |
|---|---|
| Contrato | `backend/app/domain/interfaces/steam_store.py` |
| Cliente HTTP | `backend/app/infrastructure/steam_store.py` |
| Regras e tradução | `backend/app/services/steam_import_service.py` |
| Schemas | `backend/app/domain/schemas/steam_import.py` |
| Rota | `POST /games/steam-import` em `backend/app/api/v1/endpoints/games.py` |
| Injeção | `get_steam_store` e `get_steam_import_service` em `backend/app/api/dependencies.py` |
| Coluna de duplicata | `steam_app_id` em `backend/app/domain/models/game.py` + migração `d8e2f3a4b5c6` |
| Tela | bloco "Importar da Steam" em `mobile/src/app/admin/jogo.tsx` |
| Testes | `tests/unit/test_steam_import_service.py`, `tests/integration/test_steam_import.py` |
| Lote | `backend/scripts/import_steam_games.py` |

## Antes de escrever código

1. **Confirme que a fonte é oficial e permitida.** Use só APIs públicas e
   documentadas, ou que os termos de uso permitam consultar. A PlayStation e a
   Nintendo não têm API pública de loja. Para jogos exclusivos, prefira um banco de
   dados de jogos (IGDB, RAWG), que cobre todas as plataformas numa integração só.
   Não use endpoints internos de sites sem a aprovação do usuário.
2. **Veja se a integração exige chave.** Se exigir, siga a seção **Segurança**
   antes de qualquer outra coisa.
3. **Escreva a spec** em `docs/superpowers/specs/` com: endereços usados, limite de
   consultas por minuto, campos que chegam e em qual campo nosso cada um vira.

## Estrutura (uma peça por camada)

Troque `Fonte` pelo nome da integração (`PlayStation`, `Igdb`...). Nomes de código em
inglês, comentários em português.

### 1. Contrato: `app/domain/interfaces/<fonte>_store.py`

- Classe `AbstractFonteStore(ABC)` com um método `async` e `@abstractmethod` para
  cada consulta (ex.: `get_item(id)`, `get_details(id)`).
- Os métodos devolvem `None` quando o item não existe. Não lançam 404.
- Uma única exceção, `FonteUnavailableError`, para "a fonte não respondeu".

### 2. Cliente HTTP: `app/infrastructure/<fonte>_store.py`

- Classe `FonteStore(AbstractFonteStore)`. Ela **só busca e devolve**, sem regra de
  negócio.
- Endereços e tempo limite em constantes no topo (`BASE_URL`, `TIMEOUT_SECONDS = 10`).
- `httpx.AsyncClient` com `timeout` e `transport` recebido no `__init__` (os testes
  passam um `httpx.MockTransport`).
- Peça os dados em português quando a fonte permitir (idioma e país BR).
- `raise_for_status()` e qualquer `httpx.HTTPError` ou `ValueError` (JSON inválido)
  viram `FonteUnavailableError`, com `logger.warning(...)` sem dados sensíveis.
- Se a fonte usar token temporário (OAuth "client credentials", como o IGDB), guarde
  o token **só em memória** e renove quando expirar. Não grave em banco nem em arquivo.

### 3. Regras e tradução: `app/services/<fonte>_import_service.py`

- `FonteImportService(store: AbstractFonteStore, games: AbstractGameRepository)`.
- Ordem do `import_draft(value)`:
  1. **Entender a entrada**: `parse_<fonte>_id(value)` aceita link ou número, com
     regex; entrada inválida → `BadRequestError`.
  2. **Duplicata pelo id externo, antes da rede** → `ConflictError`.
  3. **Buscar** pelo store. Item ausente ou que não é jogo (DLC, trilha sonora) →
     `NotFoundError`. `FonteUnavailableError` → `BadRequestError("<Fonte> is
     unavailable right now. Try again later.")`.
  4. **Traduzir** para o nosso formato com funções pequenas (`_clean_text`,
     `_cover_url`, `_release_date`...). Respeite os limites de `GameCreate` (título,
     gênero, `MAX_SCREENSHOTS`) cortando o excesso, em vez de deixar o Pydantic
     recusar.
  5. **Duplicata pelo título** → `ConflictError`.
  6. Devolver o rascunho.
- **A importação nunca salva.** Ela devolve um rascunho; quem salva é o admin, pelo
  `POST /games` de sempre, depois de revisar.
- Não confie no conteúdo de fora: tire HTML (`html.unescape` e limpeza), limite
  tamanhos e use só URLs `https` vindas da fonte.

### 4. Schemas: `app/domain/schemas/<fonte>_import.py`

- `FonteImportRequest` com `url: str = Field(..., min_length=1, max_length=500)`.
- Rascunho `GameDraft` reaproveitado de `steam_import.py`, ou uma subclasse de
  `GameCreate` com o id externo, se for outro campo.

### 5. Rota e injeção

- `POST /games/<fonte>-import`, `response_model` do rascunho, **só admin**
  (`_admin: AdminUser`). A rota só chama o service.
- Em `dependencies.py`: `get_<fonte>_store()` cria o cliente (lendo a chave de
  `settings`, se houver) e `get_<fonte>_import_service()` monta o service.
  Exporte `FonteImportServiceDep`.
- Registre o service em `app/services/__init__.py`.

### 6. Banco: id externo único

- Coluna `<fonte>_id` (`unique=True, index=True`, nula) em `Game`, com a busca
  `get_by_<fonte>_id` no repositório e migração Alembic (upgrade, downgrade, upgrade).
- Com duas ou mais fontes novas, proponha ao usuário um par genérico
  `external_source` + `external_id` (único em conjunto) em vez de uma coluna por fonte.

### 7. App

- Bloco "Importar da <Fonte>" em `mobile/src/app/admin/jogo.tsx`, só ao cadastrar
  jogo novo, preenchendo o formulário com o rascunho.
- Erros em português: 404 "não encontrado", 400 "não respondeu agora, tente de novo",
  409 "já está no catálogo".
- O app **só fala com a nossa API**. Ele nunca chama a fonte externa direto.

### 8. Testes (TDD, sem rede)

- Unidade: o service com um store falso (`AsyncMock` do contrato), usando um exemplo
  **real** da resposta da fonte, copiado com a data no comentário (como `HADES_ITEM`).
  Cubra: link e número, entrada inválida, duplicata por id e por título, item
  ausente, item que não é jogo, fonte fora do ar e cada regra de tradução.
- Cliente HTTP: `httpx.MockTransport`, incluindo resposta 500 e JSON inválido.
- Integração: `app.dependency_overrides[get_<fonte>_store] = lambda: FakeStore()`,
  e teste que usuário comum recebe 403.
- Nenhum teste usa chave verdadeira nem acessa a internet.

### 9. Importação em lote (opcional)

Copie `scripts/import_steam_games.py`: modo `--simular` (só leitura), senha do admin
pedida com `getpass`, pausa entre itens e espera quando a fonte recusar por excesso
de consultas (HTTP 429). O script usa a nossa API, nunca a fonte direto.

## Segurança: chaves nunca no código

**Nenhuma chave, token, senha ou segredo entra no código, nos testes, nos scripts,
na documentação, nos commits ou no app.** Sem exceção, nem "provisório", nem "só
para testar".

- **Onde a chave mora:** em variável de ambiente. Localmente, no `backend/.env` (que
  está no `.gitignore`); em produção, no painel do Render. Quem digita o valor é o
  usuário. O agente nunca digita, lê, copia nem mostra o valor.
- **Como o código lê:** só por `app/core/config.py`, com um campo novo em `Settings`
  e valor padrão vazio, como o `supabase_service_key`:

  ```python
  # IGDB (opcional): sem as duas chaves, a importação fica desligada
  igdb_client_id: str = ""
  igdb_client_secret: str = ""
  ```

  Nunca use `os.environ` espalhado pelo código, nem um valor padrão que seja uma
  chave de verdade.
- **Sem chave, a função desliga com segurança:** `get_<fonte>_store()` vê o campo
  vazio e a importação responde `BadRequestError("<Fonte> import is not
  configured.")`. A API continua subindo normalmente.
- **A chave só vive no backend.** Nada de chave no `mobile/`: variáveis
  `EXPO_PUBLIC_*`, o `app.json` e o `eas.json` vão dentro do APK e qualquer pessoa
  consegue ler.
- **Envio:** prefira cabeçalho (`Authorization`, `Client-ID`) a parâmetro na URL,
  porque URLs aparecem em logs. Se a fonte só aceitar chave na URL, nunca registre
  a URL completa.
- **Logs e erros:** nunca registre chave, token, cabeçalhos de autenticação nem a
  resposta inteira da autenticação. Mensagens de erro para o app não mencionam a
  chave nem detalhes internos.
- **Respostas da nossa API:** nunca devolvem chave ou token. O rascunho traz só dados
  do jogo.
- **Documente o nome, não o valor:** acrescente o nome da variável (ex.:
  `IGDB_CLIENT_ID=`) em `docs/deploy-render.md` e avise o usuário que ele precisa
  cadastrá-la no Render antes do deploy.
- **Se uma chave vazar** (commit, log, print, conversa): avise o usuário na hora
  para ele revogar e gerar outra no painel da fonte. Apagar o commit não resolve.
- Antes do PR, procure segredos no diff (`git diff main --stat` e uma busca por
  `key`, `secret`, `token`) e confirme que nenhum `.env` entrou.

## Checklist antes do PR

- [ ] Fonte oficial ou permitida, registrada na spec
- [ ] Contrato, cliente, service, schemas, rota e injeção nas pastas certas
- [ ] Importação devolve rascunho e não salva nada
- [ ] Id externo único no banco, com migração testada
- [ ] Rota só para admin
- [ ] Erros 400/404/409 traduzidos no app
- [ ] Testes sem rede e sem chave, suíte inteira passando
- [ ] Nenhuma chave no código, nos testes, no app nem nos logs; nome da variável
      documentado em `docs/deploy-render.md`
- [ ] PR explica se precisa de deploy no Render e de variável nova no painel
