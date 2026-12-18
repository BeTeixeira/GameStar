# Relatório: filtro de plataformas e catálogo novo

Data: 18/12/2026 · Branch: `feat/filtro-plataformas`

## Resumo

- O catálogo ganhou um **filtro de plataformas em duas etapas**: primeiro PC, Console ou
  Celular; depois a plataforma específica (Steam, Xbox, Switch...).
- Cada jogo agora guarda **em quais plataformas está**. Um jogo em várias plataformas
  (o normal) aparece em todas elas.
- As plataformas vêm **sozinhas do IGDB**, e o admin pode corrigir no cadastro do jogo.
- Está pronta uma lista com **437 jogos novos**, com foco em franquias e sequências, para
  cadastrar pelo IGDB.

> **Situação:** o código está pronto e testado. Os **422 jogos novos já foram cadastrados**
> em produção (18/12/2026), ainda sem plataforma. Faltam o merge, o deploy no Render e rodar
> o script de plataformas, que preenche os jogos novos e os antigos (passo a passo no fim).

## 1. O filtro de plataformas (app)

O filtro fica na tela **Categorias** (botão ao lado da busca), numa seção **Plataformas**
antes das categorias:

| Etapa | O que aparece | Como funciona |
|---|---|---|
| 1ª | Três botões: **PC · Console · Celular**, com o número de jogos | Tocar abre um painel embaixo, como nas categorias. Tocar de novo fecha. |
| 2ª | **Todos de Console** (por exemplo) e as plataformas do grupo, com o número de jogos | Dá para marcar várias. O jogo aparece se estiver em qualquer uma. |

Depois de escolher, o botão **Buscar** volta para o catálogo. Lá aparece o filtro ativo
(ex.: "Console · Xbox") com um X para tirar.

Plataformas disponíveis:

| Grupo | Plataformas |
|---|---|
| PC | Steam, Epic Games, GOG, Outras lojas de PC |
| Console | PlayStation, Xbox, Nintendo Switch (inclui o Switch 2), Nintendo DS / 3DS, Wii / Wii U, Nintendo clássico (NES, SNES, N64, GameCube, Game Boy) |
| Celular | Android, iPhone (iOS) |

Detalhes:
- Plataforma e categoria podem ser escolhidas juntas, e cada uma tem o seu X no catálogo.
- O filtro funciona junto com a busca.

## 2. Cadastro de jogos (admin)

- O formulário do jogo ganhou o bloco **Plataformas**, com as opções separadas por grupo.
- **Importar do IGDB** já marca as plataformas e as lojas de PC.
- **Importar da Steam** já marca Steam.

## 3. Servidor (API)

- Coluna nova `platforms` na tabela de jogos. A migração `e1f2a3b4c5d6` roda sozinha no deploy.
- A API recusa plataforma desconhecida ou repetida e sempre salva na ordem da lista.
- Rota nova, só para admin: `POST /games/{id}/igdb-platforms`. Ela consulta o IGDB pelo
  número do jogo e salva as plataformas. Com `?save=false`, só mostra o resultado.
- De onde vem cada informação do IGDB:
  - **Lojas de PC:** dos códigos externos do jogo (Steam, Epic e GOG).
  - **Consoles:** da família da plataforma (PlayStation, Xbox) ou do aparelho (Nintendo).
  - **"Outras lojas de PC":** jogo de PC sem nenhuma dessas três lojas.

## 4. Scripts para atualizar o catálogo

| Script | O que faz |
|---|---|
| `scripts/igdb_plataformas.py` (novo) | Preenche as plataformas dos jogos que **já estão** no catálogo. Hoje são 602 jogos, 557 ligados ao IGDB. Os 45 sem número do IGDB aparecem numa lista no fim, para marcar à mão. |
| `scripts/import_igdb_games.py` (já existia) com `scripts/catalogo_franquias.csv` (novo) | Cadastra os **437 jogos novos**, já com categoria, estilos, capa, fotos e plataformas. |

## 5. Jogos novos (437)

Nenhum deles está no catálogo hoje, e não há repetidos na lista.

**Franquias e sequências com mais jogos:**

| Franquia | Jogos | Franquia | Jogos |
|---|---|---|---|
| Call of Duty | 13 | Assassin's Creed (série inteira) | 13 |
| Mario (vários) | 12 | Pokémon | 11 |
| FIFA 13 a 23 (+ FC 24 e 25) | 12 | Halo | 7 |
| Final Fantasy | 7 | NBA 2K20 a 2K25 | 6 |
| Far Cry | 6 | F1 2020 a F1 24 | 5 |
| Need for Speed | 5 | Devil May Cry | 5 |
| Zelda | 5 | Sonic | 5 |
| Forza, Battlefield, Gears, Dragon Age, Metal Gear, Star Wars, LEGO, Tekken | 4 cada | PES, Tomb Raider, Kingdom Hearts, Fallout, BioShock, Half-Life, Doom, Bayonetta, Dragon Ball, Guitar Hero | 3 cada |

**Categorias que estavam fracas e foram reforçadas:**
- **Música e Ritmo:** tinha só 1 jogo. Entram Guitar Hero, Rock Band, Beat Saber, Just Dance,
  Taiko, Theatrhythm, osu!, Friday Night Funkin' e outros (cerca de 20).
- **Luta:** tinha 10. Entram Tekken, Soulcalibur, Mortal Kombat, Dragon Ball, King of
  Fighters, Guilty Gear, Smash Bros. e outros (cerca de 20).
- **Celular:** Pokémon GO, Angry Birds, Plants vs. Zombies, Fruit Ninja, Temple Run,
  Mobile Legends, Honor of Kings, Sky, Hay Day e outros.
- **Estratégia e Simulação:** StarCraft, Warcraft III, XCOM, Civilization V, Frostpunk,
  Total War, The Sims 2 e 3, SimCity 4, RollerCoaster Tycoon 2, PowerWash Simulator e outros.
- **Terror e sobrevivência:** Silent Hill, Dead Space 2 e 3, Outlast, Amnesia, Alien:
  Isolation, Five Nights at Freddy's, Dying Light e outros.

Todos os jogos têm sinopse em português no CSV. Ela só é usada quando a Steam não tem uma
em português.

**Espere alguns jogos pulados.** O script só cadastra quando o nome é **igual** ao do IGDB.
Quando o nome é parecido (`~`) ou não é achado (`?`), ele mostra o nome que o IGDB usa. Aí
basta corrigir a linha no CSV e rodar de novo. A estimativa é que entrem de 350 a 400 jogos.

## 6. Testes

| O quê | Resultado |
|---|---|
| Testes do servidor | 418 passando, 1 pulado (suíte inteira) |
| Testes novos (plataformas, rota, script, importações) | 80 passando |
| Testes do app (Jest) | 81 de 81 |
| Tipos do app (`tsc`) | ok |
| ruff e mypy `--strict` | ok |
| Migração (subir, descer, subir de novo) | ok (teste automático) |

## 7. Como publicar e atualizar o catálogo (nesta ordem, com aprovação)

1. **Merge do PR** na `main`.
2. **Deploy no Render** (Manual Deploy → Deploy latest commit). A migração roda sozinha.
   Confira em `/health/db`.
3. **App:** é só JavaScript, então sai por **EAS Update**. Não precisa de APK novo e a
   versão continua `0.2.0-beta`.
4. **Jogos novos:** já feito em 18/12/2026 (veja o resultado abaixo).
5. **Plataformas de todos os jogos.** De dentro de `backend`, rode primeiro a simulação:

   ```
   .venv\Scripts\python scripts\igdb_plataformas.py --simular --email SEU_EMAIL --base-url https://gamestar-api.onrender.com
   ```

   Depois rode o mesmo comando sem `--simular`. Ele preenche só os jogos ainda sem
   plataforma: os 422 novos e os antigos.
6. Os jogos sem número do IGDB, listados no passo 5, recebem as plataformas à mão no admin.
7. Os 14 jogos que a importação não achou (lista abaixo) entram à mão pelo admin, em
   **Adicionar jogo**, buscando no IGDB.

## Resultado da importação (preencher depois de rodar)

- Jogos novos cadastrados: **422 de 437**, sem erros. 1 já existia (Need for Speed: Most Wanted).
  Antes, 9 nomes foram corrigidos na lista para bater com o IGDB (Fallout, 6 Pokémon,
  Asphalt Legends, Cadence of Hyrule).
- Não cadastrados, porque o nome não bateu exato com o IGDB (cadastrar à mão):
  Need for Speed (2015), Assassin's Creed (2007), Silent Hill (1999), The Forest,
  Pokémon GO, Sonic X Shadow Generations, Command & Conquer Remastered Collection,
  Tony Hawk's Pro Skater 1 + 2, Tony Hawk's Pro Skater 3 + 4, Mega Man X Legacy Collection,
  Super Mario 3D World + Bowser's Fury, Spyro Reignited Trilogy, Pokkén Tournament DX,
  Advance Wars 1+2: Re-Boot Camp.
- Jogos com plataforma preenchida: ___ (preencher depois do passo 5)
- Total no catálogo depois: cerca de 1.024 (602 + 422)
