# Catálogo de jogos do GameStar

Retrato do catálogo em produção em 09/12/2026: **595 jogos**, todos com categoria e sinopse. 550 estão ligados ao IGDB e 177 à Steam.

Este arquivo é uma foto: o catálogo vivo está na API (`GET /api/v1/games`). Para atualizar a lista, peça para gerar o documento de novo.

## Como cadastrar um jogo

**Um jogo de cada vez (app):** entre com a conta admin; na Visão geral, toque no atalho de adicionar jogo (ou use a aba Jogos).

1. Use **Importar da Steam** (link ou número da loja) ou **Importar do IGDB** (busca pelo nome ou link `igdb.com/games/...`). O formulário vem preenchido: nome, capa, fotos, data, desenvolvedora, categoria, estilos e sinopse.
2. Confira a **categoria** e os **estilos** (até 3). A sugestão automática do IGDB às vezes erra (ex.: Zelda como Quebra-Cabeça).
3. Se a sinopse vier em inglês, o app avisa: escreva uma versão em português, adaptada e não literal.
4. Salve. O jogo aparece no app na hora, sem deploy.

**Vários jogos de uma vez (scripts, pasta `backend`):** pedem o e-mail admin e a senha, que só você digita. Rode sempre com `--simular` antes.

| Script | Para quê | Lista |
|---|---|---|
| `scripts/import_steam_games.py` | cadastrar jogos da Steam | `scripts/catalogo_steam.txt` |
| `scripts/import_igdb_games.py` | cadastrar jogos de outras plataformas pelo IGDB | `scripts/catalogo_igdb.csv` (Jogo;Ano;Sinopse) |
| `scripts/igdb_atualizar_catalogo.py` | ligar jogos ao IGDB, trocar sinopses e nomes | `scripts/sinopses_catalogo.csv` |
| `scripts/aplicar_categorias.py` | aplicar categoria e estilos de uma planilha | CSV com Título;Categoria;Estilo 1;Estilo 2;Estilo 3 |

## Regras do catálogo

- **Conteúdo:** só ficam de fora jogos inteiramente sexuais (hentai, jogos pornô). Violência e cenas adultas pontuais são aceitas (GTA, God of War, Fable).
- **Sinopse sempre em português.** Prefira a oficial em português (Steam, loja da Nintendo/PlayStation); se não houver, escreva uma adaptação própria.
- **Nomes repetidos:** coloque o ano no fim, ex.: `God of War (2005)` e `God of War (2018)`. Os scripts usam esse ano para escolher o lançamento certo no IGDB.
- **Sem duplicatas:** o app recusa um jogo com o mesmo nome, o mesmo número da Steam ou o mesmo número do IGDB.
- **Categoria:** uma principal e até 3 estilos, da lista abaixo. Um estilo pode ser de outra categoria (ex.: Ação-Aventura com TPS).

### Categorias e estilos

| Categoria | Estilos |
|---|---|
| Ação | Plataforma (2D / 3D), Hack and Slash, Beat 'em up (Briga de Rua), Shoot 'em up (Shmup / Navinha), Survival (Sobrevivência) |
| Tiro | FPS (First-Person Shooter), TPS (Third-Person Shooter), Tactical Shooter, Battle Royale |
| Aventura | Point-and-Click, Visual Novel, Filme Interativo (Interactive Drama), Walking Simulator |
| Ação-Aventura | Metroidvania, Survival Horror, Sandbox / Mundo Aberto (Open World) |
| RPG | Action RPG (ARPG), JRPG (Japanese RPG), CRPG (Computer RPG), Tactical RPG (TRPG / SRPG), Dungeon Crawler, Soulslike, MMORPG, Roguelike / Roguelite |
| Estratégia | RTS (Real-Time Strategy), TBS (Turn-Based Strategy), Grand Strategy, Tower Defense, MOBA, Auto Battler (Auto Chess) |
| Simulação | Simulador de Vida (Life Sim), Simulador de Fazenda / Cozy Games, Construção e Gerenciamento (Tycoon / City Builder), Simulador de Veículos / Aviação, Immersive Sim |
| Esportes e Corrida | Simulador Esportivo, Esporte Arcade, SimRacing (Simulador de Corrida), Corrida Arcade / Kart |
| Luta | Luta 2D / 2.5D Tradicional, Arena Fighter, Platform Fighter |
| Quebra-Cabeça e Tabuleiro | Puzzle de Lógica / Física, Match-3, Card Game (CCG/TCG), Party Game |
| Música e Ritmo | Simulação de Instrumentos, Dança e Precisão |

### Pendentes

Não acharam par na busca do IGDB e ainda não estão no catálogo; cadastre pelo app colando o link do igdb.com:

- God of War (2005) — troque o nome para incluir o ano antes de salvar
- Pokémon GO
- Super Mario 3D World + Bowser's Fury
- Advance Wars 1+2: Re-Boot Camp

## Jogos por categoria

| Categoria | Jogos |
|---|---|
| Ação | 108 |
| Tiro | 87 |
| Aventura | 26 |
| Ação-Aventura | 83 |
| RPG | 100 |
| Estratégia | 29 |
| Simulação | 62 |
| Esportes e Corrida | 36 |
| Luta | 10 |
| Quebra-Cabeça e Tabuleiro | 53 |
| Música e Ritmo | 1 |

Colunas: **Lançamento** (data no catálogo; na Steam pode ser a data do PC), **Steam** e **IGDB** (números usados para evitar duplicatas; vazio = não ligado).

### Ação (108)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| 60 Seconds! | 25/05/2015 | Robot Gentleman | Survival (Sobrevivência) | 368360 | 11709 |
| 7 Days to Die | 25/07/2024 | The Fun Pimps | Survival (Sobrevivência), FPS (First-Person Shooter) |  | 5574 |
| A Lenda do Herói - Edição Definitiva | 25/03/2016 | Dumativa | Plataforma (2D / 3D) | 389170 |  |
| ARK: Survival Ascended | 26/10/2023 | Studio Wildcard | Survival (Sobrevivência), Sandbox / Mundo Aberto (Open World) |  | 250509 |
| Astral Chain | 30/08/2019 | PlatinumGames | Hack and Slash |  | 115283 |
| Astro Bot | 06/09/2024 | Team Asobi | Plataforma (2D / 3D) |  | 303811 |
| Astro's Playroom | 12/11/2020 | Team Asobi | Plataforma (2D / 3D) |  | 134597 |
| Atomfall | 27/03/2025 | Rebellion | Survival (Sobrevivência), FPS (First-Person Shooter) |  | 305159 |
| Banjo-Kazooie | 29/06/1998 | Rare | Plataforma (2D / 3D) |  | 2148 |
| Castle Crashers | 26/09/2012 | The Behemoth | Beat 'em up (Briga de Rua) | 204360 | 3153 |
| Castlevania Anniversary Collection | 16/05/2019 | KONAMI | Plataforma (2D / 3D) | 1018010 |  |
| Castlevania: Lords of Shadow 2 | 25/02/2014 | MercurySteam | Hack and Slash | 239250 | 1182 |
| Castlevania: Lords of Shadow – Ultimate Edition | 27/08/2013 | MercurySteam | Hack and Slash | 234080 |  |
| Casualties: Unknown | 09/11/2026 | Orsoniks | Survival (Sobrevivência) |  | 360263 |
| Celeste | 25/01/2018 | Maddy Makes Games Inc. | Plataforma (2D / 3D) | 504230 | 26226 |
| Conan Exiles Enhanced | 08/05/2018 | Funcom | Survival (Sobrevivência), Sandbox / Mundo Aberto (Open World) |  | 402464 |
| Core Keeper | 27/08/2024 | Pugstorm | Survival (Sobrevivência) |  | 152127 |
| Crash Bandicoot 4: It’s About Time | 18/10/2022 | Toys for Bob | Plataforma (2D / 3D) | 1378990 | 135254 |
| Crash Bandicoot N. Sane Trilogy | 29/06/2018 | Vicarious Visions | Plataforma (2D / 3D) | 731490 |  |
| Crossing Souls | 13/02/2018 | Fourattic | Beat 'em up (Briga de Rua) | 331690 | 11176 |
| Cuphead | 29/09/2017 | Studio MDHR Entertainment Inc. | Plataforma (2D / 3D), Shoot 'em up (Shmup / Navinha) |  | 9061 |
| DayZ | 13/12/2018 | Bohemia Interactive | Survival (Sobrevivência) |  | 2117 |
| Dead Island 2 | 22/04/2024 | Dambuster Studios | Hack and Slash, Survival Horror |  | 7329 |
| Death's Door | 20/07/2021 | Acid Nerve | Hack and Slash | 894020 | 145099 |
| Don't Starve Together | 21/04/2016 | Klei Entertainment | Survival (Sobrevivência) |  | 17832 |
| Donkey Kong Bananza | 17/07/2025 | Nintendo EPD Production Group No. 8 | Plataforma (2D / 3D) |  | 338106 |
| Donkey Kong Country: Tropical Freeze | 13/02/2014 | Retro Studios | Plataforma (2D / 3D) |  | 2923 |
| Dune: Awakening | 10/06/2025 | Funcom | Survival (Sobrevivência), MMORPG |  | 214394 |
| Enshrouded | 15/10/2026 | Keen Games GmbH | Survival (Sobrevivência), Action RPG (ARPG) |  | 248643 |
| Geometry Dash | 22/12/2014 | RobTop Games | Plataforma (2D / 3D), Dança e Precisão |  | 11642 |
| Getting Over It with Bennett Foddy | 06/12/2017 | Bennett Foddy | Plataforma (2D / 3D) | 240720 | 72373 |
| God of War (2018) | 14/01/2022 | Santa Monica Studio | Hack and Slash |  | 19560 |
| God of War II | 13/03/2007 | SCE Santa Monica Studio | Hack and Slash |  | 551 |
| God of War III | 16/03/2010 | SCE Santa Monica Studio | Hack and Slash |  | 499 |
| God of War Ragnarök | 19/09/2024 | Santa Monica Studio | Hack and Slash |  | 112875 |
| God of War: Ascension | 12/03/2013 | SCE Santa Monica Studio | Hack and Slash |  | 1291 |
| God of War: Chains of Olympus | 04/03/2008 | Ready At Dawn | Hack and Slash |  | 552 |
| God of War: Ghost of Sparta | 02/11/2010 | Ready At Dawn | Hack and Slash |  | 550 |
| Grand Theft Auto VI | 19/11/2026 | Rockstar Games | Sandbox / Mundo Aberto (Open World) |  | 52189 |
| GRIS | 13/12/2018 | Nomada Studio | Plataforma (2D / 3D) | 683320 | 22917 |
| Grounded | 27/09/2022 | Obsidian Entertainment | Survival (Sobrevivência) |  | 125624 |
| Grounded 2 | 29/07/2025 | Obsidian Entertainment | Survival (Sobrevivência) |  | 348187 |
| Hi-Fi RUSH | 25/01/2023 | Tango Gameworks | Hack and Slash, Dança e Precisão | 1817230 | 233585 |
| Hyrule Warriors: Age of Calamity | 19/11/2020 | Omega Force | Hack and Slash |  | 138343 |
| It Takes Two | 26/03/2021 | Hazelight Studios | Plataforma (2D / 3D), Puzzle de Lógica / Física |  | 135243 |
| Jak and Daxter: The Precursor Legacy | 03/12/2001 | Naughty Dog | Plataforma (2D / 3D) |  | 1528 |
| Katana ZERO | 18/04/2019 | Askiisoft | Plataforma (2D / 3D), Hack and Slash | 460950 | 20150 |
| Kirby and the Forgotten Land | 27/04/2022 |  | Plataforma (2D / 3D) |  | 208400 |
| LEGO Batman: O Legado do Cavaleiro das Trevas | 22/05/2026 | TT Games | Plataforma (2D / 3D) |  |  |
| LEGO Harry Potter Collection | 08/10/2024 | TT Games | Plataforma (2D / 3D) |  | 315367 |
| LEGO Marvel Super Heroes | 22/10/2013 | Traveller's Tales | Plataforma (2D / 3D) | 249130 | 2050 |
| LEGO Marvel Super Heroes 2 | 14/11/2017 | TT Games | Plataforma (2D / 3D) | 647830 | 28815 |
| LEGO MARVEL's Avengers | 26/01/2016 | Traveller's Tales | Plataforma (2D / 3D) | 405310 | 423220 |
| LEGO Star Wars: A Saga Skywalker | 05/04/2022 | TT Games | Plataforma (2D / 3D) |  |  |
| Like a Dragon Gaiden: The Man Who Erased His Name | 08/11/2023 | RGG Studio | Beat 'em up (Briga de Rua) | 2375550 | 217624 |
| Like a Dragon: Pirate Yakuza in Hawaii | 20/02/2025 | RGG Studio | Beat 'em up (Briga de Rua) | 3061810 | 317317 |
| LittleBigPlanet 3 | 18/11/2014 | Sumo Digital | Plataforma (2D / 3D), Party Game |  | 7330 |
| Metroid Dread | 07/10/2021 | Nintendo Entertainment Planning & Development | Metroidvania |  | 15698 |
| Once Human | 09/07/2024 | Starry Studio | Survival (Sobrevivência), TPS (Third-Person Shooter) |  | 204538 |
| Palworld | 10/07/2026 | Pocketpair | Survival (Sobrevivência), Sandbox / Mundo Aberto (Open World) |  | 151665 |
| Party Hard | 25/08/2015 | Pinokl Games |  | 356570 | 12070 |
| PEAK | 16/06/2025 | Team PEAK | Survival (Sobrevivência) |  | 349524 |
| Phantom Blade Zero | 29/10/2026 | S-GAME Studio | Hack and Slash |  | 250618 |
| Pizza Tower | 26/01/2023 | Tour De Pizza | Plataforma (2D / 3D) | 2231450 | 135818 |
| Princess Peach: Showtime! | 22/03/2024 | Good-Feel | Plataforma (2D / 3D) |  | 254340 |
| Project Zomboid | 08/11/2013 | The Indie Stone | Survival (Sobrevivência) |  | 3189 |
| Raft | 20/06/2022 | Redbeet Interactive | Survival (Sobrevivência) |  | 27082 |
| Ratchet & Clank: Em Uma Outra Dimensão | 26/07/2023 | Insomniac Games | Plataforma (2D / 3D), TPS (Third-Person Shooter) |  |  |
| Rayman Legends | 03/09/2013 | Ubisoft Montpellier | Plataforma (2D / 3D) | 242550 | 1968 |
| Rayman Origins | 29/03/2012 | Ubisoft Montpellier | Plataforma (2D / 3D) | 207490 | 288944 |
| RuneScape: Dragonwilds | 15/09/2026 | Jagex Ltd | Survival (Sobrevivência) |  | 337712 |
| Rust | 08/02/2018 | Facepunch Studios | Survival (Sobrevivência) |  | 3277 |
| Sackboy: Uma Grande Aventura | 27/10/2022 | Sumo Digital | Plataforma (2D / 3D) | 1599660 |  |
| Shovel Knight: Treasure Trove | 26/06/2014 | Yacht Club Games | Plataforma (2D / 3D) | 250760 |  |
| Sifu | 28/03/2023 | Sloclap | Beat 'em up (Briga de Rua) |  | 144022 |
| Sly 2: Band of Thieves | 14/09/2004 | Sucker Punch Productions | Plataforma (2D / 3D) |  | 1799 |
| Sonic Mania | 29/08/2017 | Christian Whitehead | Plataforma (2D / 3D) | 584400 | 21062 |
| Split Fiction | 06/03/2025 | Hazelight Studios | Plataforma (2D / 3D), TPS (Third-Person Shooter) |  | 325594 |
| STAR WARS Jedi: Survivor | 28/04/2023 | Respawn | Hack and Slash, Soulslike |  | 201156 |
| Stellar Blade | 11/06/2025 | SHIFT UP Corporation | Hack and Slash |  | 117170 |
| Stray | 19/07/2022 | BlueTwelve Studio | Plataforma (2D / 3D) |  | 110248 |
| Streets of Rage 4 | 30/04/2020 | Dotemu | Beat 'em up (Briga de Rua) | 985890 | 107262 |
| Subnautica | 24/01/2018 | Unknown Worlds Entertainment | Survival (Sobrevivência) | 264710 | 9254 |
| Subnautica 2 | 14/05/2026 | Unknown Worlds Entertainment | Survival (Sobrevivência) |  | 320140 |
| Subnautica: Below Zero | 14/05/2021 | Unknown Worlds Entertainment | Survival (Sobrevivência) | 848450 | 107315 |
| Subway Surfers | 24/05/2012 | SYBO Games | Plataforma (2D / 3D) |  | 6166 |
| SUPER CHICKEN JUMPER | 24/09/2021 | Sewer Cat | Plataforma (2D / 3D) | 584640 | 172471 |
| Super Mario 64 | 23/06/1996 | Nintendo Entertainment Analysis & Development | Plataforma (2D / 3D) |  | 1074 |
| Super Mario Bros. 3 | 23/10/1988 | Nintendo R&D4 | Plataforma (2D / 3D) |  | 1068 |
| Super Mario Bros. Wonder | 20/10/2023 | Nintendo EPD Production Group No. 10 | Plataforma (2D / 3D) |  | 254339 |
| Super Mario Galaxy | 01/11/2007 | Nintendo Entertainment Analysis & Development | Plataforma (2D / 3D) |  | 1077 |
| Super Mario Galaxy 2 | 23/05/2010 | Nintendo Entertainment Analysis & Development | Plataforma (2D / 3D) |  | 1078 |
| Super Mario Maker 2 | 28/06/2019 | Nintendo EPD Production Group No. 10 | Plataforma (2D / 3D) |  | 115276 |
| Super Mario Odyssey | 27/10/2017 | Nintendo EPD Production Group No. 8 | Plataforma (2D / 3D), Sandbox / Mundo Aberto (Open World) |  | 26758 |
| Super Mario World | 21/11/1990 | Nintendo Entertainment Analysis & Development | Plataforma (2D / 3D) |  | 1070 |
| Super Meat Boy | 30/11/2010 | Team Meat | Plataforma (2D / 3D) | 40800 | 885 |
| Super Metroid | 19/03/1994 | Nintendo R&D1 | Metroidvania |  | 1103 |
| Terraria | 16/05/2011 | Re-Logic | Survival (Sobrevivência), Plataforma (2D / 3D) |  | 1879 |
| The Isle | 02/12/2015 | Afterthought LLC | Survival (Sobrevivência) |  | 25838 |
| Valheim | 09/09/2026 | Iron Gate AB | Survival (Sobrevivência) |  | 104967 |
| Yakuza 0 | 01/08/2018 | Ryu Ga Gotoku Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 638970 | 11397 |
| Yakuza 3 Remastered | 28/01/2021 | RGG Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 1088710 | 103015 |
| Yakuza 4 Remastered | 28/01/2021 | RGG Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 1105500 | 103016 |
| Yakuza 5 Remastered | 28/01/2021 | RGG Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 1105510 | 103017 |
| Yakuza 6: The Song of Life | 25/03/2021 | RGG Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 1388590 | 12527 |
| Yakuza Kiwami | 11/12/2025 | RGG Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 3717330 | 12595 |
| Yakuza Kiwami 2 | 11/12/2025 | RGG Studio | Beat 'em up (Briga de Rua), Sandbox / Mundo Aberto (Open World) | 3717340 | 55090 |
| Yoshi's Crafted World | 29/03/2019 | Good-Feel | Plataforma (2D / 3D) |  | 37135 |

### Tiro (87)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| Aimlabs | 17/06/2023 | Statespace | FPS (First-Person Shooter) |  | 67902 |
| Apex Legends | 05/11/2020 | Respawn | Battle Royale, FPS (First-Person Shooter) |  | 114795 |
| ARC Raiders | 30/10/2025 | Embark Studios | TPS (Third-Person Shooter), Survival (Sobrevivência) |  | 185258 |
| Arena Breakout: Infinite | 16/09/2025 | Morefun Studios | Tactical Shooter, FPS (First-Person Shooter) |  | 298915 |
| Arma 3 | 12/09/2013 | Bohemia Interactive | Tactical Shooter, FPS (First-Person Shooter) |  | 1881 |
| Arma Reforger | 16/11/2023 | Bohemia Interactive | Tactical Shooter, FPS (First-Person Shooter) |  | 201789 |
| Atomic Heart | 20/02/2023 | Mundfish | FPS (First-Person Shooter), Immersive Sim |  | 76747 |
| Avatar: Frontiers of Pandora | 17/06/2024 | Massive Entertainment – A Ubisoft Studio | FPS (First-Person Shooter), Sandbox / Mundo Aberto (Open World) |  | 152202 |
| Battlefield 1 | 11/06/2020 | DICE | FPS (First-Person Shooter) |  | 18320 |
| Battlefield 4 | 11/06/2020 | DICE | FPS (First-Person Shooter) |  | 1979 |
| Battlefield 6 | 10/10/2025 | Battlefield Studios | FPS (First-Person Shooter) |  | 317407 |
| Battlefield V | 22/10/2020 | DICE | FPS (First-Person Shooter) |  | 83728 |
| Bodycam | 07/06/2024 | Reissad | FPS (First-Person Shooter), Tactical Shooter |  | 248994 |
| Borderlands 4 | 11/09/2025 | Gearbox Software | FPS (First-Person Shooter), Action RPG (ARPG) |  | 314246 |
| Brawl Stars | 12/12/2018 | Supercell | MOBA, Party Game |  | 55945 |
| Call of Duty | 28/10/2022 | Treyarch | FPS (First-Person Shooter) |  | 621 |
| Call of Duty: Black Ops 6 | 01/11/2024 | Treyarch | FPS (First-Person Shooter) |  | 302156 |
| Call of Duty: Black Ops Cold War | 08/03/2023 | Treyarch | FPS (First-Person Shooter) |  | 137001 |
| Call of Duty: Black Ops II | 12/11/2012 | Treyarch | FPS (First-Person Shooter) |  | 1122 |
| Call of Duty: Black Ops III | 06/11/2015 | Treyarch | FPS (First-Person Shooter) |  | 136212 |
| Call of Duty: Mobile | 14/05/2019 | Timi | FPS (First-Person Shooter), Battle Royale |  | 106805 |
| Call of Duty: Modern Warfare 4 | 23/10/2026 | Infinity Ward | FPS (First-Person Shooter) |  | 403310 |
| Call of Duty: Warzone | 16/11/2022 | Infinity Ward | Battle Royale, FPS (First-Person Shooter) |  | 217815 |
| Call of Duty: WWII | 03/11/2017 | Sledgehammer Games | FPS (First-Person Shooter) |  | 28204 |
| CONTROL Resonant | 24/09/2026 | Remedy Entertainment | TPS (Third-Person Shooter) |  | 225582 |
| CONTROL Ultimate Edition | 27/08/2020 | Remedy Entertainment | TPS (Third-Person Shooter), Metroidvania | 870780 |  |
| Counter-Strike 2 | 21/08/2012 | Valve | Tactical Shooter, FPS (First-Person Shooter) |  | 242408 |
| Deep Rock Galactic | 13/05/2020 | Ghost Ship Games | FPS (First-Person Shooter) | 548430 | 27134 |
| Delta Force | 04/12/2024 | Team Jade | FPS (First-Person Shooter), Tactical Shooter |  | 262186 |
| Destiny 2 | 01/10/2019 | Bungie | FPS (First-Person Shooter), MMORPG |  | 25657 |
| DOOM Eternal | 20/03/2020 | id Software | FPS (First-Person Shooter) |  | 103298 |
| DOOM: The Dark Ages | 15/05/2025 | id Software | FPS (First-Person Shooter) |  | 302704 |
| Escape from Tarkov | 15/11/2025 | Battlestate Games | Tactical Shooter, FPS (First-Person Shooter) |  | 15536 |
| Far Cry 5 | 27/03/2018 | Ubisoft Montreal | FPS (First-Person Shooter), Sandbox / Mundo Aberto (Open World) |  | 28552 |
| Fortnite | 29/06/2020 | Epic Games | Battle Royale, TPS (Third-Person Shooter) |  | 1905 |
| Free Fire | 04/12/2017 | 111dots Studio | Battle Royale, TPS (Third-Person Shooter) |  | 87622 |
| Gears of War 4 | 11/10/2016 | The Coalition | TPS (Third-Person Shooter) |  | 11186 |
| Gears of War: E-Day | 06/10/2026 | The Coalition | TPS (Third-Person Shooter) |  | 305160 |
| GoldenEye 007 | 23/08/1997 | Rare | FPS (First-Person Shooter) |  | 1638 |
| Halo 5: Guardians | 27/10/2015 | 343 Industries | FPS (First-Person Shooter) |  | 6803 |
| Halo Infinite | 15/11/2021 | 343 Industries | FPS (First-Person Shooter) | 1240440 | 103281 |
| Halo: Campaign Evolved | 28/07/2026 | Halo Studios | FPS (First-Person Shooter) |  | 375232 |
| Halo: The Master Chief Collection | 03/12/2019 | 343 Industries | FPS (First-Person Shooter) |  |  |
| HELLDIVERS 2 | 08/02/2024 | Arrowhead Game Studios | TPS (Third-Person Shooter) |  | 250616 |
| Hunt: Showdown 1896 | 27/08/2019 | Crytek | FPS (First-Person Shooter), Tactical Shooter |  | 7291 |
| Kid Icarus: Uprising | 22/03/2012 | Sora | TPS (Third-Person Shooter) |  | 3665 |
| Killzone Shadow Fall | 15/11/2013 | Guerrilla Games | FPS (First-Person Shooter) |  | 1937 |
| Left 4 Dead | 18/11/2008 | Valve | FPS (First-Person Shooter), Survival Horror | 500 | 122 |
| Left 4 Dead 2 | 17/11/2009 | Valve | FPS (First-Person Shooter), Survival Horror |  | 124 |
| Marvel Rivals | 06/12/2024 | NetEase Games | TPS (Third-Person Shooter) |  | 294041 |
| MechWarrior 5: Mercenaries | 27/05/2021 | Piranha Games Inc. | FPS (First-Person Shooter) |  | 26227 |
| METAL GEAR SOLID Δ: SNAKE EATER | 28/08/2025 | KONAMI | TPS (Third-Person Shooter) |  |  |
| METAL GEAR SOLID: MASTER COLLECTION Vol.2 | 27/08/2026 | KONAMI | TPS (Third-Person Shooter) |  |  |
| Metro Exodus | 14/02/2020 | 4A Games | FPS (First-Person Shooter), Survival Horror |  | 37016 |
| NARAKA: BLADEPOINT | 12/08/2021 | 24 Entertainment | Battle Royale, Hack and Slash |  | 127352 |
| Overwatch | 10/08/2023 | Blizzard Entertainment, Inc. | FPS (First-Person Shooter) |  | 125174 |
| PAYDAY 2 | 13/08/2013 | OVERKILL - a Starbreeze Studio. | FPS (First-Person Shooter) |  | 2058 |
| PAYDAY 3 | 21/09/2023 | Starbreeze Entertainment | FPS (First-Person Shooter) | 1272080 | 27270 |
| PAYDAY The Heist | 20/10/2011 | OVERKILL - a Starbreeze Studio. | FPS (First-Person Shooter) | 24240 | 1381 |
| Perfect Dark | 22/05/2000 | Rare | FPS (First-Person Shooter) |  | 1463 |
| PUBG Mobile | 19/03/2018 | LightSpeed Studios | Battle Royale, TPS (Third-Person Shooter) |  | 95340 |
| PUBG: BATTLEGROUNDS | 21/12/2017 | PUBG Corporation | Battle Royale |  | 27789 |
| Ready or Not | 13/12/2023 | VOID Interactive | Tactical Shooter |  | 28489 |
| S.T.A.L.K.E.R. 2: Heart of Chornobyl | 20/11/2024 | GSC Game World | FPS (First-Person Shooter), Survival (Sobrevivência) |  | 101440 |
| Saros | 30/04/2026 | Housemarque | TPS (Third-Person Shooter), Roguelike / Roguelite |  | 331215 |
| Splatoon 3 | 09/09/2022 | Nintendo EPD Production Group No. 5 | TPS (Third-Person Shooter) |  | 143613 |
| Squad | 23/09/2020 | Offworld | Tactical Shooter |  | 9495 |
| STALZONE | 09/12/2022 | EXBO | FPS (First-Person Shooter), Tactical Shooter |  | 133748 |
| SULFUR | 28/10/2026 | Perfect Random | FPS (First-Person Shooter), Roguelike / Roguelite |  | 233970 |
| Sunset Overdrive | 16/11/2018 | Insomniac Games | TPS (Third-Person Shooter), Sandbox / Mundo Aberto (Open World) | 847370 | 3247 |
| Team Fortress 2 | 10/10/2007 | Valve | FPS (First-Person Shooter) |  | 891 |
| THE FINALS | 08/12/2023 | Embark Studios | FPS (First-Person Shooter) |  |  |
| The First Descendant | 30/06/2024 | NEXON Games Co., Ltd. | TPS (Third-Person Shooter) |  | 208476 |
| theHunter: Call of the Wild | 16/02/2017 | Expansive Worlds | FPS (First-Person Shooter), Sandbox / Mundo Aberto (Open World) |  | 26381 |
| Titanfall 2 | 18/06/2020 | Respawn Entertainment | FPS (First-Person Shooter) |  | 17447 |
| Tom Clancy's Ghost Recon Breakpoint | 23/01/2023 | Ubisoft Paris | TPS (Third-Person Shooter), Tactical Shooter, Sandbox / Mundo Aberto (Open World) |  | 118218 |
| Tom Clancy's Rainbow Six Siege | 01/12/2015 | Ubisoft Montreal | Tactical Shooter |  |  |
| Tom Clancy’s The Division 2 | 12/01/2023 | Ubisoft | TPS (Third-Person Shooter) |  | 90099 |
| ULTRAKILL | 03/09/2020 | Arsi &quot;Hakita&quot; Patala | FPS (First-Person Shooter) |  | 124333 |
| UNCHARTED: Coleção Legado dos Ladrões | 19/10/2022 | Naughty Dog LLC | TPS (Third-Person Shooter) |  |  |
| Valorant | 02/06/2020 | Riot Games | Tactical Shooter, FPS (First-Person Shooter) |  | 126459 |
| WARDOGS | 10/09/2026 | BULKHEAD | FPS (First-Person Shooter), Tactical Shooter |  | 388285 |
| Warframe | 25/03/2013 | Digital Extremes | TPS (Third-Person Shooter), Hack and Slash |  | 2903 |
| Warhammer 40,000: Boltgun 2 | 14/10/2026 | Auroch Digital | FPS (First-Person Shooter) |  | 344669 |
| Warhammer 40,000: Darktide | 30/11/2022 | Fatshark | FPS (First-Person Shooter), Hack and Slash |  | 135998 |
| Warhammer 40,000: Space Marine 2 | 09/09/2024 | Saber Interactive | TPS (Third-Person Shooter), Hack and Slash |  | 185252 |
| World War Z | 21/09/2021 | Saber Interactive Inc | TPS (Third-Person Shooter) |  | 20910 |

### Aventura (26)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| A Short Hike | 30/07/2019 | adamgryu | Walking Simulator | 1055540 | 116753 |
| A Way Out | 18/06/2020 | Hazelight Studios | Filme Interativo (Interactive Drama), TPS (Third-Person Shooter) |  | 36897 |
| Ace Attorney Investigations Collection | 06/09/2024 | CAPCOM Co., Ltd. | Visual Novel | 2401970 |  |
| Am I Nima | 27/11/2026 | HO! Games |  |  | 329692 |
| Apollo Justice: Ace Attorney Trilogy | 25/01/2024 | CAPCOM Co., Ltd. | Visual Novel | 2187220 |  |
| Beat Cop | 30/03/2017 | Pixel Crow | Point-and-Click | 461950 | 18860 |
| Beholder | 09/11/2016 | Alawar Stargaze (Warm Lamp Games) | Point-and-Click | 475550 | 24905 |
| Big Walk | 04/08/2026 | House House | Walking Simulator |  | 279624 |
| Cube Escape Collection | 14/10/2020 | Rusty Lake | Point-and-Click | 1292940 |  |
| Detroit: Become Human | 18/06/2020 | Quantic Dream | Filme Interativo (Interactive Drama) |  | 14362 |
| Doki Doki Literature Club Plus! | 30/06/2021 | Team Salvato | Visual Novel | 1388880 | 152122 |
| DREDGE | 30/03/2023 | Black Salt Games |  | 1562430 | 164867 |
| Firewatch | 09/02/2016 | Campo Santo | Walking Simulator | 383870 | 9730 |
| Horizon Call of the Mountain | 22/02/2023 | Firesprite Ltd |  |  | 186309 |
| Journey | 11/06/2020 | thatgamecompany | Walking Simulator | 638230 |  |
| Life is Strange 2 | 26/09/2018 | DONTNOD Entertainment | Filme Interativo (Interactive Drama) | 532210 | 62151 |
| Life is Strange Remastered | 01/02/2022 | Deck Nine | Filme Interativo (Interactive Drama) | 1265920 | 144775 |
| Little Kitty, Big City | 09/05/2024 | Double Dagger Studio | Walking Simulator | 1177980 | 145937 |
| Our Life: Now & Forever | 27/11/2026 | GB Patch Games | Visual Novel |  | 187392 |
| Phoenix Wright: Ace Attorney Trilogy | 09/04/2019 | CAPCOM Co., Ltd. | Visual Novel | 787480 |  |
| Replica | 11/07/2016 | Somi | Point-and-Click | 496890 | 20125 |
| Tell Me Why | 27/08/2020 | DONTNOD Entertainment | Filme Interativo (Interactive Drama) | 1180660 | 125628 |
| The Last Guardian | 06/12/2016 | Team Ico | Puzzle de Lógica / Física |  | 117 |
| The Quarry | 10/06/2022 | Supermassive Games | Filme Interativo (Interactive Drama), Survival Horror | 1577120 | 194404 |
| What Remains of Edith Finch | 25/04/2017 | Giant Sparrow | Walking Simulator | 501300 | 11233 |
| WITCH ON THE HOLY NIGHT | 14/12/2023 | TYPE-MOON | Visual Novel |  | 201065 |

### Ação-Aventura (83)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| 007 First Light | 26/05/2026 | IO Interactive A/S | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 141114 |
| Alan Wake 2 | 27/10/2023 | Remedy Entertainment | Survival Horror |  | 185246 |
| ANIMAL WELL | 09/05/2024 | Billy Basso | Metroidvania | 813230 | 191435 |
| Batman: Arkham Asylum Game of the Year Edition | 26/03/2010 | Rocksteady Studios | Metroidvania, Beat 'em up (Briga de Rua) | 35140 |  |
| Batman: Arkham City - Game of the Year Edition | 07/09/2012 | Rocksteady Studios | Sandbox / Mundo Aberto (Open World), Beat 'em up (Briga de Rua) | 200260 |  |
| Batman: Arkham Knight | 23/06/2015 | Rocksteady Studios | Sandbox / Mundo Aberto (Open World), Beat 'em up (Briga de Rua) | 208650 | 5503 |
| Batman: Arkham Origins | 25/10/2013 | WB Games Montreal | Sandbox / Mundo Aberto (Open World), Beat 'em up (Briga de Rua) | 209000 | 83899 |
| Castlevania Advance Collection | 24/09/2021 | KONAMI | Metroidvania | 1552550 |  |
| Castlevania Dominus Collection | 27/08/2024 | KONAMI | Metroidvania | 2369900 |  |
| Clive Barker's Hellraiser: Revival | 08/10/2026 | Saber Interactive | Survival Horror |  | 356552 |
| Crimson Desert Enhanced | 19/03/2026 | Pearl Abyss | Sandbox / Mundo Aberto (Open World), Action RPG (ARPG) |  | 125633 |
| Days Gone | 18/05/2021 | Bend Studio | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 19561 |
| Dead by Daylight | 14/06/2016 | Behaviour Interactive Inc. | Survival Horror |  | 18866 |
| Dead Space | 27/01/2023 | Motive | Survival Horror, TPS (Third-Person Shooter) |  | 159119 |
| DEATH STRANDING 2: ON THE BEACH | 19/03/2026 | KOJIMA PRODUCTIONS | Sandbox / Mundo Aberto (Open World) |  | 228530 |
| DEATH STRANDING DIRECTOR'S CUT | 30/03/2022 | KOJIMA PRODUCTIONS | Sandbox / Mundo Aberto (Open World) |  | 152063 |
| Garry's Mod | 29/11/2006 | Facepunch Studios | Sandbox / Mundo Aberto (Open World), Party Game |  | 3278 |
| Ghost of Tsushima VERSÃO DO DIRETOR | 16/05/2024 | Sucker Punch Productions | Sandbox / Mundo Aberto (Open World), Hack and Slash |  |  |
| Ghost of Yōtei | 02/10/2025 | Sucker Punch Productions | Sandbox / Mundo Aberto (Open World) |  | 317627 |
| Grand Theft Auto III | 22/10/2001 | DMA Design | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) | 12100 | 730 |
| Grand Theft Auto IV: The Complete Edition | 24/03/2020 | Rockstar North | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  |  |
| Grand Theft Auto V | 14/04/2015 | Rockstar North | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 1020 |
| Grand Theft Auto: Chinatown Wars | 17/03/2009 | Rockstar Leeds | Sandbox / Mundo Aberto (Open World) |  | 3270 |
| Grand Theft Auto: Liberty City Stories | 24/10/2005 | Rockstar Leeds | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 3263 |
| Grand Theft Auto: San Andreas | 26/10/2004 | Rockstar North | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) | 12120 | 732 |
| Grand Theft Auto: Vice City | 27/10/2002 | Rockstar North | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) | 12110 | 733 |
| Grand Theft Auto: Vice City Stories | 31/10/2006 | Rockstar Leeds | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 3262 |
| Gravity Rush 2 | 18/01/2017 | SIE Japan Studio | Sandbox / Mundo Aberto (Open World) |  | 12528 |
| Hollow Knight | 24/02/2017 | Team Cherry | Metroidvania |  | 14593 |
| Hollow Knight: Silksong | 04/09/2025 | Team Cherry | Metroidvania |  | 115289 |
| HOOD | 27/11/2026 | AOZ | Sandbox / Mundo Aberto (Open World), Survival (Sobrevivência) |  | 431944 |
| Horizon Forbidden West - Edição Completa | 21/03/2024 | Guerrilla | Sandbox / Mundo Aberto (Open World), Action RPG (ARPG) |  |  |
| Horizon Zero Dawn Complete Edition | 07/08/2020 | Guerrilla | Sandbox / Mundo Aberto (Open World), Action RPG (ARPG) |  |  |
| Indiana Jones e o Grande Círculo | 09/12/2024 | MachineGames | Sandbox / Mundo Aberto (Open World) |  |  |
| inFAMOUS Second Son | 21/03/2014 | Sucker Punch Productions | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 1941 |
| Infinity Nikki | 28/04/2025 | Infold Games | Sandbox / Mundo Aberto (Open World) |  | 228349 |
| Luigi's Mansion 3 | 31/10/2019 | Next Level Games | Puzzle de Lógica / Física |  | 109455 |
| Marvel's Spider-Man 2 | 30/01/2025 | Insomniac Games | Sandbox / Mundo Aberto (Open World) |  | 127044 |
| Marvel’s Spider-Man Remastered | 12/08/2022 | Insomniac Games | Sandbox / Mundo Aberto (Open World) |  | 138949 |
| Marvel’s Spider-Man: Miles Morales | 18/11/2022 | Insomniac Games | Sandbox / Mundo Aberto (Open World) |  | 134581 |
| Metal Gear Solid 4: Guns of the Patriots | 12/06/2008 | Kojima Productions | Tactical Shooter, TPS (Third-Person Shooter) |  | 380 |
| Metroid Prime 4: Beyond | 04/12/2025 | Nintendo EPD Production Group No. 6 | FPS (First-Person Shooter), Metroidvania |  | 37136 |
| Metroid Prime Remastered | 08/02/2023 | Retro Studios | FPS (First-Person Shooter), Metroidvania |  | 236663 |
| Middle-earth: Shadow of War | 10/10/2017 | Monolith Productions | Sandbox / Mundo Aberto (Open World), Action RPG (ARPG) |  | 27421 |
| Ori and the Blind Forest: Definitive Edition | 27/04/2016 | Moon Studios GmbH | Metroidvania | 387290 | 19456 |
| Ori and the Will of the Wisps | 11/03/2020 | Moon Studios GmbH | Metroidvania | 1057090 | 37001 |
| Phasmophobia | 18/09/2020 | Kinetic Games | Survival Horror |  | 132516 |
| R.E.P.O. | 26/02/2025 | semiwork | Survival Horror, Party Game |  | 332780 |
| Ratchet & Clank | 12/04/2016 | Insomniac Games | TPS (Third-Person Shooter), Plataforma (2D / 3D) |  | 11065 |
| Red Dead Redemption | 29/10/2024 | Rockstar Games | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 434 |
| Red Dead Redemption 2 | 05/11/2019 | Rockstar Games | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 25076 |
| Resident Evil | 20/01/2015 | CAPCOM Co., Ltd. | Survival Horror | 304240 | 24869 |
| Resident Evil 0 | 19/01/2016 | CAPCOM Co., Ltd. | Survival Horror | 339340 | 15108 |
| Resident Evil 2 | 25/01/2019 | CAPCOM Co., Ltd. | Survival Horror, TPS (Third-Person Shooter) | 883710 | 19686 |
| Resident Evil 3 | 03/04/2020 | CAPCOM Co., Ltd. | Survival Horror, TPS (Third-Person Shooter) | 952060 | 115115 |
| Resident Evil 4 | 24/03/2023 | CAPCOM Co., Ltd. | Survival Horror, TPS (Third-Person Shooter) | 2050650 | 132181 |
| Resident Evil 5 | 15/09/2009 | Capcom | Survival Horror, TPS (Third-Person Shooter) | 21690 | 847 |
| Resident Evil 6 | 21/03/2013 | Capcom | Survival Horror, TPS (Third-Person Shooter) | 221040 | 1082 |
| Resident Evil 7 Biohazard | 24/01/2017 | CAPCOM Co., Ltd. | Survival Horror, FPS (First-Person Shooter) | 418370 | 19562 |
| Resident Evil Requiem | 27/02/2026 | CAPCOM Co., Ltd. | Survival Horror | 3764200 | 347668 |
| Resident Evil Revelations | 21/05/2013 | Capcom | Survival Horror, TPS (Third-Person Shooter) | 222480 | 150045 |
| Resident Evil Revelations 2 | 25/02/2015 | CAPCOM Co., Ltd. | Survival Horror, TPS (Third-Person Shooter) | 287290 | 7725 |
| Resident Evil Village | 07/05/2021 | CAPCOM Co., Ltd. | Survival Horror, FPS (First-Person Shooter) | 1196590 | 55163 |
| ROB RUN | 04/11/2026 | Kefir | Sandbox / Mundo Aberto (Open World) |  | 416015 |
| Sea of Thieves: 2026 Edition | 03/06/2020 | Rare Ltd | Sandbox / Mundo Aberto (Open World) |  |  |
| Shadow of the Colossus | 06/02/2018 | Bluepoint Games | Puzzle de Lógica / Física |  | 37094 |
| SILENT HILL 2 | 08/10/2024 | Bloober Team SA | Survival Horror |  | 222341 |
| SILENT HILL f | 25/09/2025 | NeoBards Entertainment Ltd. | Survival Horror |  | 222343 |
| SILENT HILL: Townfall | 24/09/2026 | Screen Burn | Survival Horror |  | 222342 |
| Star Wars Outlaws | 21/11/2024 | Massive Entertainment – A Ubisoft Studio | Sandbox / Mundo Aberto (Open World), TPS (Third-Person Shooter) |  | 252827 |
| The Last of Us Part I | 28/03/2023 | Naughty Dog LLC | Survival Horror, TPS (Third-Person Shooter) |  | 204350 |
| The Last of Us Parte II Remastered | 03/04/2025 | Naughty Dog LLC | Survival Horror, TPS (Third-Person Shooter) |  |  |
| The Legend of Zelda: A Link to the Past | 21/11/1991 | Nintendo Entertainment Analysis & Development | Puzzle de Lógica / Física |  | 1026 |
| The Legend of Zelda: Breath of the Wild | 03/03/2017 | Nintendo EPD Production Group No. 3 | Sandbox / Mundo Aberto (Open World), Puzzle de Lógica / Física |  | 7346 |
| The Legend of Zelda: Echoes of Wisdom | 26/09/2024 | Grezzo | Puzzle de Lógica / Física |  | 306149 |
| The Legend of Zelda: Link's Awakening | 20/09/2019 | Grezzo | Puzzle de Lógica / Física |  | 115284 |
| The Legend of Zelda: Majora's Mask | 27/04/2000 | Nintendo EAD Software Development Group No.3 | Puzzle de Lógica / Física |  | 1030 |
| The Legend of Zelda: Ocarina of Time | 21/11/1998 | Nintendo Entertainment Analysis & Development | Puzzle de Lógica / Física |  | 1029 |
| The Legend of Zelda: Skyward Sword HD | 16/07/2021 | Nintendo EPD Production Group No. 3 | Puzzle de Lógica / Física |  | 143614 |
| The Legend of Zelda: Tears of the Kingdom | 12/05/2023 | Nintendo EPD Production Group No. 3 | Sandbox / Mundo Aberto (Open World), Puzzle de Lógica / Física |  | 119388 |
| The Legend of Zelda: The Wind Waker | 13/12/2002 | Nintendo Entertainment Analysis & Development | Puzzle de Lógica / Física, Sandbox / Mundo Aberto (Open World) |  | 1033 |
| TUNIC | 16/03/2022 | TUNIC Team | Metroidvania | 553420 | 23733 |
| Uncharted 2: Among Thieves | 13/10/2009 | Naughty Dog | TPS (Third-Person Shooter) |  | 565 |

### RPG (100)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| AION 2 | 05/10/2026 | NC | MMORPG |  | 117297 |
| Aniimo | 16/09/2026 | Pawprint Studio | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 348202 |
| Arknights: Endfield | 14/10/2026 | Hypergryph | Action RPG (ARPG) |  | 194558 |
| Asgard's Wrath 2 | 15/12/2023 | Sanzaru Games | Action RPG (ARPG) |  | 251569 |
| Baldur's Gate 3 | 03/08/2023 | Larian Studios | CRPG (Computer RPG) |  | 119171 |
| Black Desert | 15/11/2017 | Pearl Abyss | MMORPG |  | 6292 |
| Bloodborne | 24/03/2015 | FromSoftware | Soulslike, Action RPG (ARPG) |  | 7334 |
| Brotato | 23/06/2023 | Blobfish | Roguelike / Roguelite, Shoot 'em up (Shmup / Navinha) |  | 199116 |
| Clair Obscur: Expedition 33 | 24/04/2025 | Sandfall Interactive | JRPG (Japanese RPG) | 1903340 | 305152 |
| Cult of the Lamb | 11/08/2022 | Massive Monster | Roguelike / Roguelite, Construção e Gerenciamento (Tycoon / City Builder) | 1313140 | 165351 |
| Cyberpunk 2077 | 10/12/2020 | CD Projekt Red | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 1877 |
| DARK SOULS II: Scholar of the First Sin | 01/04/2015 | FromSoftware, Inc. | Soulslike |  | 8222 |
| Dark Souls III | 12/04/2016 | FromSoftware | Soulslike |  | 11133 |
| DARK SOULS: REMASTERED | 23/05/2018 | QLOC | Soulslike |  | 81085 |
| Dead Cells | 06/08/2018 | Motion Twin | Roguelike / Roguelite, Metroidvania | 588650 | 26855 |
| Demon's Souls | 12/11/2020 | Bluepoint Games | Soulslike, Action RPG (ARPG) |  | 134606 |
| Diablo II: Resurrected | 22/09/2021 | Blizzard Entertainment | Action RPG (ARPG), Dungeon Crawler |  | 142803 |
| Diablo IV | 17/10/2023 | Blizzard Entertainment, Inc. | Dungeon Crawler, Action RPG (ARPG) |  | 125165 |
| Disco Elysium - The Final Cut | 15/10/2019 | ZA/UM | CRPG (Computer RPG) |  | 141540 |
| Divinity: Original Sin 2 - Definitive Edition | 14/09/2017 | Larian Studios | CRPG (Computer RPG) |  | 103337 |
| Dungeonbound | 16/11/2026 | louidev | Dungeon Crawler, Auto Battler (Auto Chess) |  | 422022 |
| Elden Ring | 25/02/2022 | FromSoftware | Soulslike, Sandbox / Mundo Aberto (Open World) |  | 119133 |
| Enter the Gungeon | 05/04/2016 | Dodge Roll | Roguelike / Roguelite, Shoot 'em up (Shmup / Navinha) | 311690 | 11182 |
| Esoteric Ebb | 03/03/2026 | Christoffer Bodegård | CRPG (Computer RPG) |  | 213016 |
| Fable (2004) | 14/09/2004 | Big Blue Box | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 521 |
| Fable II | 21/10/2008 | Lionhead Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 522 |
| Fable III | 26/10/2010 | Lionhead Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) | 105400 | 504 |
| Fallout 4 | 10/11/2015 | Bethesda Game Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 9630 |
| Fallout 76 | 14/04/2020 | Bethesda Game Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 103020 |
| FINAL FANTASY RESONANCE | 22/10/2026 | Square Enix | JRPG (Japanese RPG) |  | 405454 |
| FINAL FANTASY VII REBIRTH | 23/01/2025 | Square Enix | JRPG (Japanese RPG), Action RPG (ARPG) |  | 133236 |
| FINAL FANTASY VII REMAKE INTERGRADE | 17/06/2022 | Square Enix | JRPG (Japanese RPG), Action RPG (ARPG) |  |  |
| FINAL FANTASY XIV Online | 18/02/2014 | Square Enix | MMORPG, JRPG (Japanese RPG) |  | 386 |
| FINAL FANTASY XVI | 17/09/2024 | Square Enix | Action RPG (ARPG), JRPG (Japanese RPG) |  | 31551 |
| Fire Emblem Engage | 20/01/2023 | Intelligent Systems | Tactical RPG (TRPG / SRPG) |  | 217550 |
| Fire Emblem: Three Houses | 26/07/2019 | Intelligent Systems | Tactical RPG (TRPG / SRPG) |  | 26845 |
| Genshin Impact | 28/09/2020 | HoYoverse | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 119277 |
| GrandChase | 28/07/2021 | KOG | Action RPG (ARPG), Beat 'em up (Briga de Rua) |  |  |
| Grim Dawn | 25/02/2016 | Crate Entertainment | Dungeon Crawler, Action RPG (ARPG) |  | 1907 |
| Guild Wars 2 | 23/08/2022 | ArenaNet® | MMORPG |  | 1183 |
| Hades | 17/09/2020 | Supergiant Games | Roguelike / Roguelite, Hack and Slash |  | 113112 |
| Hades II | 25/09/2025 | Supergiant Games | Roguelike / Roguelite, Hack and Slash |  | 228525 |
| Have a Nice Death | 22/03/2023 | Magic Design Studios | Roguelike / Roguelite, Hack and Slash | 1740720 | 185241 |
| Hogwarts Legacy | 10/02/2023 | Avalanche Software | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 136625 |
| Honkai: Star Rail | 26/04/2023 | HoYoverse | JRPG (Japanese RPG) |  | 178282 |
| Indivisible | 08/10/2019 | Lab Zero Games | JRPG (Japanese RPG), Metroidvania | 421170 | 13555 |
| Kingdom Come: Deliverance | 13/02/2018 | Warhorse Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 4843 |
| Kingdom Come: Deliverance II | 04/02/2025 | Warhorse Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 298526 |
| Lies of P | 18/09/2023 | NEOWIZ | Soulslike |  | 148241 |
| Like a Dragon: Infinite Wealth | 25/01/2024 | RGG Studio | JRPG (Japanese RPG) | 2072450 | 217623 |
| Limbus Company | 26/02/2023 | ProjectMoon | Tactical RPG (TRPG / SRPG) |  | 194106 |
| MapleStory | 09/08/2012 | NEXON Korea Corporation | MMORPG |  | 9804 |
| Mass Effect Legendary Edition | 14/05/2021 | BioWare | Action RPG (ARPG), TPS (Third-Person Shooter) |  |  |
| Minecraft Dungeons | 22/09/2021 | Mojang Studios | Dungeon Crawler | 1672970 | 110474 |
| Monster Hunter Wilds | 28/02/2025 | CAPCOM Co., Ltd. | Action RPG (ARPG), Hack and Slash |  | 279661 |
| Monster Hunter: World | 08/08/2018 | CAPCOM Co., Ltd. | Action RPG (ARPG), Hack and Slash | 582010 | 36926 |
| Mount & Blade II: Bannerlord | 25/10/2022 | TaleWorlds Entertainment | Action RPG (ARPG), Grand Strategy |  | 9608 |
| NieR:Automata | 17/03/2017 | Square Enix | Action RPG (ARPG), Hack and Slash |  | 11208 |
| Nioh 3 | 06/02/2026 | KOEI TECMO GAMES CO., LTD. | Soulslike |  | 347123 |
| Paper Mario: The Thousand-Year Door | 23/05/2024 | Intelligent Systems | JRPG (Japanese RPG) |  | 266690 |
| Path of Exile | 23/10/2013 | Grinding Gear Games | Dungeon Crawler, Action RPG (ARPG) |  | 1911 |
| Path of Exile 2 | 06/12/2024 | Grinding Gear Games | Dungeon Crawler, Action RPG (ARPG) |  | 125642 |
| Peglin | 27/08/2024 | Red Nexus Games Inc. | Roguelike / Roguelite, Puzzle de Lógica / Física | 1296610 | 133512 |
| Persona 3 Reload | 02/02/2024 | Atlus | JRPG (Japanese RPG) |  | 252647 |
| Persona 5 Royal | 21/10/2022 | Atlus | JRPG (Japanese RPG) |  | 114283 |
| Pokémon Legends: Arceus | 28/01/2022 | Game Freak | JRPG (Japanese RPG), Sandbox / Mundo Aberto (Open World) |  | 144054 |
| Pokémon Legends: Z-A | 16/10/2025 | Game Freak | JRPG (Japanese RPG), Action RPG (ARPG) |  | 288327 |
| Pokémon Scarlet | 18/11/2022 | Game Freak | JRPG (Japanese RPG), Sandbox / Mundo Aberto (Open World) |  | 191931 |
| Pokémon Sword | 15/11/2019 | Game Freak | JRPG (Japanese RPG) |  | 37382 |
| Queen's Domain | 30/10/2026 | Freshly Baked Games LLC | Action RPG (ARPG) |  | 258775 |
| Risk of Rain 2 | 11/08/2020 | Hopoo Games | Roguelike / Roguelite, TPS (Third-Person Shooter) |  | 28512 |
| Salt and Sanctuary | 17/05/2016 | Ska Studios | Soulslike, Metroidvania | 283640 | 7709 |
| Sea of Stars: Sunset Edition | 29/08/2023 | Sabotage Studio | JRPG (Japanese RPG) | 1244090 |  |
| Sekiro: Shadows Die Twice | 22/03/2019 | FromSoftware | Soulslike |  | 76882 |
| Shin Megami Tensei V: Vengeance | 14/06/2024 | ATLUS | JRPG (Japanese RPG) |  | 287850 |
| Shotgun King: The Final Checkmate | 12/05/2022 | PUNKCAKE Delicieux | Roguelike / Roguelite, Puzzle de Lógica / Física | 1972440 | 196030 |
| South Park: The Fractured But Whole | 16/10/2017 | Ubisoft San Francisco | Tactical RPG (TRPG / SRPG) | 488790 | 11161 |
| South Park: The Stick of Truth | 04/03/2014 | Obsidian Entertainment | JRPG (Japanese RPG) | 213670 | 1262 |
| Starfield | 06/09/2023 | Bethesda Game Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 96437 |
| Super Mario RPG | 17/11/2023 | ArtePiazza | JRPG (Japanese RPG) |  | 254327 |
| TBH: Task Bar Hero | 27/05/2026 | Nugem Studio |  |  | 372510 |
| The Binding of Isaac: Rebirth | 04/11/2014 | Nicalis, Inc. | Roguelike / Roguelite |  | 7789 |
| The Blood of Dawnwalker | 02/09/2026 | Rebel Wolves | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 282831 |
| The Elder Scrolls IV: Oblivion Remastered | 22/04/2025 | Bethesda Game Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 267306 |
| The Elder Scrolls Online | 22/05/2017 | ZeniMax Online Studios | MMORPG |  | 1081 |
| The Elder Scrolls V: Skyrim Special Edition | 27/10/2016 | Bethesda Game Studios | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 19457 |
| The Outer Worlds 2 | 29/10/2025 | Obsidian Entertainment | Action RPG (ARPG), FPS (First-Person Shooter) |  | 152246 |
| The Witcher 3: Wild Hunt | 19/05/2015 | CD Projekt Red | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 1942 |
| Titan Souls | 14/04/2015 | Acid Nerve | Soulslike | 297130 | 9559 |
| Undertale | 15/09/2015 | tobyfox | JRPG (Japanese RPG) | 391540 | 12517 |
| Vampire Survivors | 20/10/2022 | poncle | Roguelike / Roguelite | 1794680 | 186725 |
| Where Winds Meet | 14/11/2025 | Everstone Studio | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 214414 |
| World of Warcraft | 23/11/2004 | Blizzard Entertainment | MMORPG |  | 123 |
| Wuthering Waves | 28/04/2025 | KURO GAMES | Action RPG (ARPG), Sandbox / Mundo Aberto (Open World) |  | 202956 |
| Xenoblade Chronicles 3 | 29/07/2022 | Monolith Soft | JRPG (Japanese RPG), Sandbox / Mundo Aberto (Open World) |  | 191411 |
| Xenoblade Chronicles X: Definitive Edition | 20/03/2025 | Monolith Soft | JRPG (Japanese RPG), Sandbox / Mundo Aberto (Open World) |  | 321048 |
| Xenoblade Chronicles: Definitive Edition | 29/05/2020 | Monolith Soft | JRPG (Japanese RPG), Sandbox / Mundo Aberto (Open World) |  | 122238 |
| Yakuza: Like a Dragon | 10/11/2020 | RGG Studio | JRPG (Japanese RPG) | 1235140 | 36550 |
| Zenless Zone Zero | 16/06/2026 | COGNOSPHERE PTE. LTD. | Action RPG (ARPG), Hack and Slash |  | 200551 |
| ZERO PARADES: Director's Cut | 21/05/2026 | ZA/UM | CRPG (Computer RPG) |  | 421057 |

### Estratégia (29)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| Age of Empires II: Definitive Edition | 14/11/2019 | World's Edge | RTS (Real-Time Strategy) |  | 55056 |
| Age of Empires IV: Anniversary Edition | 28/10/2021 | World's Edge | RTS (Real-Time Strategy) |  | 221950 |
| Age of Mythology: Retold | 04/09/2024 | World's Edge | RTS (Real-Time Strategy) |  | 222803 |
| Bloons TD 6 | 18/12/2018 | Ninja Kiwi | Tower Defense |  | 103380 |
| Clash of Clans | 02/08/2012 | Supercell | Construção e Gerenciamento (Tycoon / City Builder) |  | 5589 |
| Clash Royale | 04/01/2016 | Supercell | Card Game (CCG/TCG), Tower Defense |  | 15707 |
| Company of Heroes 3 | 23/02/2023 | Relic Entertainment | RTS (Real-Time Strategy) |  | 156150 |
| Crusader Kings III | 01/09/2020 | Paradox Development Studio | Grand Strategy |  | 124954 |
| Dota 2 | 09/07/2013 | Valve | MOBA |  | 2963 |
| Eternal Return | 20/07/2023 | Nimble Neuron | MOBA, Battle Royale |  | 135842 |
| Hearts of Iron IV | 06/06/2016 | Paradox Development Studio | Grand Strategy |  | 15894 |
| Heroes of Might and Magic: Olden Era | 30/04/2026 | Unfrozen | TBS (Turn-Based Strategy) |  |  |
| Into the Breach | 27/02/2018 | Subset Games | TBS (Turn-Based Strategy) | 590380 | 27117 |
| League of Legends | 27/10/2009 | Riot Games | MOBA |  | 115 |
| Legião da sorte - Slotbound | 13/11/2026 | Optima Arch | Auto Battler (Auto Chess), Tower Defense, Roguelike / Roguelite |  |  |
| Mario + Rabbids Sparks of Hope | 20/10/2022 | Ubisoft Paris | TBS (Turn-Based Strategy) |  | 152201 |
| Pikmin 4 | 21/07/2023 | Nintendo Entertainment Planning & Development | RTS (Real-Time Strategy), Puzzle de Lógica / Física |  | 59843 |
| Pit People | 02/03/2018 | The Behemoth | TBS (Turn-Based Strategy) | 291860 | 17207 |
| Pokémon Unite | 20/07/2021 | Timi | MOBA |  | 135381 |
| Sid Meier's Civilization VII | 10/02/2025 | Firaxis Games | TBS (Turn-Based Strategy) |  | 305006 |
| Sid Meier’s Civilization VI | 21/10/2016 | Firaxis Games | TBS (Turn-Based Strategy) |  | 19130 |
| STAR WARS Zero Company | 27/08/2026 | Bit Reactor | TBS (Turn-Based Strategy) |  | 340113 |
| StarCraft II: Wings of Liberty | 27/07/2010 | Blizzard Entertainment | RTS (Real-Time Strategy) |  | 239 |
| Stellaris | 09/05/2016 | Paradox Development Studio | Grand Strategy |  | 11582 |
| Super Auto Pets | 24/09/2021 | Team Wood Games | Auto Battler (Auto Chess) | 1714040 | 146641 |
| Total War: WARHAMMER II | 28/09/2017 | CREATIVE ASSEMBLY | RTS (Real-Time Strategy), TBS (Turn-Based Strategy) |  | 28028 |
| Total War: WARHAMMER III | 17/02/2022 | CREATIVE ASSEMBLY | RTS (Real-Time Strategy), TBS (Turn-Based Strategy) |  | 143114 |
| Totally Accurate Battle Simulator | 01/04/2021 | Landfall | RTS (Real-Time Strategy) | 508440 | 21642 |
| Zombies Aren't Real | 13/11/2026 | Jogamedev | Tower Defense, RTS (Real-Time Strategy) |  | 425594 |

### Simulação (62)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| ACE COMBAT 8: WINGS OF THEVE | 01/10/2026 | Bandai Namco Aces Inc. | Simulador de Veículos / Aviação |  | 381247 |
| American Truck Simulator | 02/02/2016 | SCS Software | Simulador de Veículos / Aviação |  | 9667 |
| Animal Crossing: New Horizons | 20/03/2020 | Nintendo EPD Production Group No. 5 | Simulador de Vida (Life Sim), Simulador de Fazenda / Cozy Games |  | 109462 |
| Anno 1800 | 16/04/2019 | Ubisoft Mainz | Construção e Gerenciamento (Tycoon / City Builder) |  | 55036 |
| BeamNG.drive | 29/05/2015 | BeamNG | Simulador de Veículos / Aviação |  | 17131 |
| Bongo Cat | 05/03/2025 | Irox Games |  |  | 334486 |
| Cities: Skylines | 10/03/2015 | Colossal Order | Construção e Gerenciamento (Tycoon / City Builder) |  | 9066 |
| Cities: Skylines II | 24/10/2023 | Iceflake Studios | Construção e Gerenciamento (Tycoon / City Builder) |  | 240902 |
| CRACK | 26/10/2026 | Rafoli |  |  | 420601 |
| Crime Scene Cleaner | 14/08/2024 | President Studio | Simulador de Vida (Life Sim) | 1040200 | 415814 |
| DAVE THE DIVER | 28/06/2023 | MINTROCKET | Construção e Gerenciamento (Tycoon / City Builder) | 1868140 | 203722 |
| Disney Dreamlight Valley | 05/12/2023 | Gameloft | Simulador de Vida (Life Sim), Simulador de Fazenda / Cozy Games |  | 198506 |
| Dressmaker | 21/09/2026 | Cozy Lives | Simulador de Fazenda / Cozy Games |  | 365465 |
| Euro Truck Simulator 2 | 12/10/2012 | SCS Software | Simulador de Veículos / Aviação |  | 3070 |
| Factorio | 14/08/2020 | Wube Software LTD. | Construção e Gerenciamento (Tycoon / City Builder) |  | 7046 |
| Farming Simulator 25 | 12/11/2024 | GIANTS Software | Simulador de Fazenda / Cozy Games, Simulador de Veículos / Aviação |  | 306822 |
| Forager | 18/04/2019 | HopFrog | Simulador de Fazenda / Cozy Games | 751780 | 25580 |
| Foundation | 31/01/2025 | Polymorph Games | Construção e Gerenciamento (Tycoon / City Builder) |  | 88392 |
| Game Dev Tycoon | 29/08/2013 | Greenheart Games 💚 | Construção e Gerenciamento (Tycoon / City Builder) | 239820 | 2599 |
| Graveyard Keeper | 15/08/2018 | Lazy Bear Games | Simulador de Fazenda / Cozy Games | 599140 | 27384 |
| Heartopia | 17/01/2026 | XD | Simulador de Vida (Life Sim) |  | 340595 |
| Hello Kitty Island Adventure | 30/01/2025 | Sunblink | Simulador de Vida (Life Sim) |  | 254871 |
| HITMAN World of Assassination | 20/01/2022 | IO Interactive A/S | Immersive Sim, TPS (Third-Person Shooter) |  |  |
| How They Built the Pyramids | 13/11/2026 | Pattez Games | Construção e Gerenciamento (Tycoon / City Builder) |  | 429651 |
| How to Fish | 20/08/2026 | Dazed Games | Party Game |  |  |
| Jurassic World Evolution 3 | 21/10/2025 | Frontier Developments | Construção e Gerenciamento (Tycoon / City Builder) |  | 347650 |
| Manor Lords | 26/04/2024 | Slavic Magic | Construção e Gerenciamento (Tycoon / City Builder), RTS (Real-Time Strategy) |  | 137206 |
| Microsoft Flight Simulator (2020) 40th Anniversary Edition | 25/08/2026 | Asobo Studio | Simulador de Veículos / Aviação |  |  |
| Microsoft Flight Simulator 2024 | 19/11/2024 | Asobo Studio | Simulador de Veículos / Aviação |  | 252830 |
| Minecraft | 19/12/2016 | Mojang Studios | Sandbox / Mundo Aberto (Open World), Survival (Sobrevivência) |  | 135400 |
| Moon Sweepers | 23/10/2026 | DragDrop Games |  |  | 423053 |
| No Asteroids | 24/11/2026 | Unruled Games |  |  | 427422 |
| Passpartout: The Starving Artist | 06/06/2017 | Flamebait Games | Simulador de Vida (Life Sim) | 582550 | 25214 |
| PC Store Together | 24/11/2026 | Sykes Games | Construção e Gerenciamento (Tycoon / City Builder) |  | 426378 |
| Planet Coaster | 17/11/2016 | Frontier Developments | Construção e Gerenciamento (Tycoon / City Builder) | 493340 | 18829 |
| Planet Zoo 2 | 13/10/2026 | Frontier Developments | Construção e Gerenciamento (Tycoon / City Builder) |  | 402959 |
| Potato Please | 03/11/2026 | Golden Horn Studios |  |  | 420360 |
| Probably Stolen - Cyberpunk Shopkeeper Sim | 28/10/2026 | Questing Goose Studio | Construção e Gerenciamento (Tycoon / City Builder) |  |  |
| Punch Club | 08/01/2016 | Lazy Bear Games | Construção e Gerenciamento (Tycoon / City Builder) | 394310 | 15931 |
| Punch Club 2: Fast Forward | 20/07/2023 | Lazy Bear Games | Construção e Gerenciamento (Tycoon / City Builder) | 1161590 | 55916 |
| Reshine | 26/11/2026 | Quite OK Games | Simulador de Fazenda / Cozy Games |  | 399078 |
| RimWorld | 17/10/2018 | Ludeon Studios | Construção e Gerenciamento (Tycoon / City Builder) |  | 9789 |
| RoadCraft | 20/05/2025 | Saber Interactive | Simulador de Veículos / Aviação |  | 314239 |
| Roblox | 01/09/2006 | Roblox Corporation | Sandbox / Mundo Aberto (Open World), Party Game |  | 17269 |
| Schedule I | 24/03/2025 | TVGS | Construção e Gerenciamento (Tycoon / City Builder) |  | 328373 |
| SHRED A BILLION | 24/11/2026 | ImSoTiredStudio |  |  | 429388 |
| Ski-E-O! Ski Resort Tycoon | 12/11/2026 | Falling Damage Games | Construção e Gerenciamento (Tycoon / City Builder) |  | 414510 |
| Slime Rancher | 01/08/2017 | Monomi Park | Simulador de Fazenda / Cozy Games | 433340 | 16287 |
| Slime Rancher 2 | 23/09/2025 | Monomi Park | Simulador de Fazenda / Cozy Games | 1657630 | 152243 |
| SnowRunner | 17/05/2021 | Saber Interactive | Simulador de Veículos / Aviação |  | 107215 |
| Spiritfarer: Edição Farewell | 18/08/2020 | Thunder Lotus | Simulador de Fazenda / Cozy Games | 972660 |  |
| SPORE | 19/12/2008 | Maxis™ | Simulador de Vida (Life Sim) | 17390 | 1876 |
| Stardew Valley | 26/02/2016 | ConcernedApe | Simulador de Fazenda / Cozy Games |  | 17000 |
| The Sims 4 | 18/06/2020 | Maxis | Simulador de Vida (Life Sim) |  | 3212 |
| Tiny Glade | 23/09/2024 | Pounce Light | Construção e Gerenciamento (Tycoon / City Builder) | 2198150 | 228516 |
| Train Sim World 7 | 15/09/2026 | Dovetail Games | Simulador de Veículos / Aviação |  | 414945 |
| Two Point Hospital | 30/08/2018 | Two Point Studios | Construção e Gerenciamento (Tycoon / City Builder) | 535930 | 82117 |
| Two Point Museum | 04/03/2025 | Two Point Studios | Construção e Gerenciamento (Tycoon / City Builder) |  | 313595 |
| VRChat | 01/02/2017 | VRChat Inc. | Simulador de Vida (Life Sim) |  | 33615 |
| War Thunder | 15/08/2013 | Gaijin Entertainment | Simulador de Veículos / Aviação |  | 2165 |
| Workers & Resources: Soviet Republic | 20/06/2024 | 3Division | Construção e Gerenciamento (Tycoon / City Builder) |  | 103065 |
| World of Warships | 15/11/2017 | Wargaming Group Limited | Simulador de Veículos / Aviação |  | 5587 |

### Esportes e Corrida (36)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| Assetto Corsa | 19/12/2014 | Kunos Simulazioni | SimRacing (Simulador de Corrida) |  | 5597 |
| Assetto Corsa Competizione | 29/05/2019 | Kunos Simulazioni | SimRacing (Simulador de Corrida) |  | 89444 |
| EA SPORTS College Football 27 | 09/07/2026 | Tiburon | Simulador Esportivo |  | 400601 |
| EA SPORTS FC 26 | 25/09/2025 | EA Canada | Simulador Esportivo |  | 353848 |
| EA SPORTS FC 27 | 24/09/2026 | EA CANADA | Simulador Esportivo |  | 408819 |
| EA SPORTS Madden NFL 27 | 13/08/2026 | Tiburon | Simulador Esportivo |  |  |
| eFootball | 30/09/2021 | KONAMI | Simulador Esportivo |  | 159096 |
| F1 25 | 30/05/2025 | Codemasters | SimRacing (Simulador de Corrida) |  | 336964 |
| Forza Horizon 5 | 09/11/2021 | Playground Games | Corrida Arcade / Kart, Sandbox / Mundo Aberto (Open World) |  | 141503 |
| Forza Horizon 6 | 19/05/2026 | Playground Games | Corrida Arcade / Kart, Sandbox / Mundo Aberto (Open World) |  | 348330 |
| Gran Turismo 7 | 04/03/2022 | Polyphony Digital | SimRacing (Simulador de Corrida) |  | 101006 |
| HOT WHEELS UNLEASHED | 30/09/2021 | Milestone S.r.l. | Corrida Arcade / Kart | 1271700 | 144072 |
| iRacing | 12/01/2015 | iRacing.com Motorsport Simulations | SimRacing (Simulador de Corrida) |  | 8204 |
| just volleyball | 16/11/2026 | temkosoft | Esporte Arcade |  | 419607 |
| Kirby Air Riders | 20/11/2025 | Sora | Corrida Arcade / Kart, Party Game |  | 338105 |
| Le Mans Ultimate | 22/07/2025 | Studio 397 | SimRacing (Simulador de Corrida) |  | 253412 |
| Mario Kart 8 Deluxe | 28/04/2017 | Nintendo EPD Production Group No. 9 | Corrida Arcade / Kart, Party Game |  | 26764 |
| Mario Kart World | 05/06/2025 | Nintendo EPD Production Group No. 9 | Corrida Arcade / Kart, Party Game, Sandbox / Mundo Aberto (Open World) |  | 338067 |
| Mario Strikers: Battle League | 10/06/2022 | Next Level Games | Esporte Arcade, Party Game |  | 191398 |
| Mario Tennis Aces | 22/06/2018 | Camelot Software Planning | Esporte Arcade, Party Game |  | 81145 |
| NBA 2K27 | 04/09/2026 | Visual Concepts | Simulador Esportivo |  | 408823 |
| Need for Speed Heat | 04/06/2020 | Ghost Games | Corrida Arcade / Kart |  | 119161 |
| Need for Speed Hot Pursuit Remastered | 06/11/2020 | Stellar Entertainment Limited | Corrida Arcade / Kart | 1328660 | 139346 |
| Need for Speed Most Wanted | 18/06/2020 | Criterion Games | Corrida Arcade / Kart | 1262560 | 210161 |
| Need for Speed Payback | 18/06/2020 | Ghost Games | Corrida Arcade / Kart | 1262580 | 36662 |
| Need for Speed Rivals | 04/06/2020 | Criterion Games | Corrida Arcade / Kart | 1262600 | 2074 |
| Need for Speed Unbound | 02/12/2022 | Criterion Games | Corrida Arcade / Kart | 1846380 | 219442 |
| Nintendo Switch Sports | 29/04/2022 | Nintendo EPD Production Group No. 4 | Esporte Arcade, Party Game |  | 191408 |
| Riders Republic | 08/06/2023 | Ubisoft Annecy | Esporte Arcade, Sandbox / Mundo Aberto (Open World) |  | 138766 |
| Ring Fit Adventure | 18/10/2019 | Nintendo Entertainment Planning & Development | Esporte Arcade |  | 122338 |
| Rocket League | 07/07/2015 | Psyonix LLC | Esporte Arcade |  | 11198 |
| Sonic Racing: CrossWorlds | 25/09/2025 | Sonic Team | Corrida Arcade / Kart |  | 325608 |
| STAR WARS: Galactic Racer | 06/10/2026 | Fuse Games | Corrida Arcade / Kart |  | 381248 |
| The Crew 2 | 29/06/2018 | Ivory Tower | Corrida Arcade / Kart, Sandbox / Mundo Aberto (Open World) | 646910 | 28856 |
| The Crew Motorfest | 18/04/2024 | Ubisoft Ivory Tower | Corrida Arcade / Kart, Sandbox / Mundo Aberto (Open World) | 2698940 | 234256 |
| Wii Sports | 19/11/2006 | Nintendo EAD Software Development Group No.2 | Esporte Arcade, Party Game |  | 2181 |

### Luta (10)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| Brawlhalla | 17/10/2017 | Blue Mammoth Games | Platform Fighter |  | 10233 |
| Injustice 2 | 30/11/2017 | NetherRealm Studios | Luta 2D / 2.5D Tradicional | 627270 | 19470 |
| Injustice: Gods Among Us Ultimate Edition | 12/11/2013 | NetherRealm Studios | Luta 2D / 2.5D Tradicional | 242700 |  |
| Mortal Kombat 1 | 19/09/2023 | NetherRealm Studios | Luta 2D / 2.5D Tradicional |  | 239392 |
| Mortal Kombat 11 | 23/04/2019 | NetherRealm Studios | Luta 2D / 2.5D Tradicional |  | 112916 |
| Mortal Kombat X | 14/04/2015 | NetherRealm Studios | Luta 2D / 2.5D Tradicional | 307780 | 7292 |
| Street Fighter 6 | 02/06/2023 | CAPCOM Co., Ltd. | Luta 2D / 2.5D Tradicional |  | 191692 |
| Street Fighter V | 16/02/2016 | CAPCOM Co., Ltd. | Luta 2D / 2.5D Tradicional | 310950 | 8258 |
| Super Smash Bros. Ultimate | 07/12/2018 | Sora | Platform Fighter, Party Game |  | 90101 |
| Ultra Street Fighter IV |  | Capcom | Luta 2D / 2.5D Tradicional | 45760 | 6656 |

### Quebra-Cabeça e Tabuleiro (53)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| Among Us | 16/11/2018 | Innersloth | Party Game | 945360 | 111469 |
| Balatro | 20/02/2024 | LocalThunk | Card Game (CCG/TCG), Roguelike / Roguelite | 2379780 | 251833 |
| Blue Prince | 10/04/2025 | Dogubomb | Puzzle de Lógica / Física |  | 149657 |
| BOMBANANA! | 02/09/2026 | Lefto Studio | Party Game, Puzzle de Lógica / Física |  | 404342 |
| Candy Crush Saga | 01/04/2012 | King | Puzzle de Lógica / Física |  | 251430 |
| Captain Toad: Treasure Tracker | 13/11/2014 | Nintendo EAD Software Development Group No.2 | Puzzle de Lógica / Física, Plataforma (2D / 3D) |  | 7337 |
| Chants of Sennaar | 05/09/2023 | Rundisc | Puzzle de Lógica / Física, Point-and-Click |  | 198499 |
| COCOON | 29/09/2023 | Geometric Interactive | Puzzle de Lógica / Física | 1497440 | 204627 |
| Fall Guys | 04/08/2020 | Mediatonic | Party Game | 1097150 | 119313 |
| Gamble With Your Friends | 01/05/2026 | TEAM GWYF | Party Game |  | 361027 |
| Goose Goose Duck | 03/10/2021 | Gaggle Studios, Inc. | Party Game | 1568590 | 144442 |
| Hearthstone | 11/03/2014 | Blizzard Entertainment | Card Game (CCG/TCG) |  | 1279 |
| Human Fall Flat | 22/07/2016 | No Brakes Games | Puzzle de Lógica / Física, Party Game | 477160 | 16992 |
| Keep Talking and Nobody Explodes | 08/10/2015 | Steel Crate Games | Puzzle de Lógica / Física, Party Game | 341800 | 13226 |
| Little Inferno | 19/11/2012 | Tomorrow Corporation | Puzzle de Lógica / Física | 221260 | 1363 |
| Magic: The Gathering Arena | 23/05/2023 | Wizards of the Coast | Card Game (CCG/TCG) |  | 54538 |
| Order of the Sinking Star | 08/10/2026 | Thekla, Inc. | Puzzle de Lógica / Física |  | 381222 |
| Outer Wilds | 18/06/2020 | Mobius Digital | Puzzle de Lógica / Física |  | 11737 |
| Overcooked! 2 | 07/08/2018 | Ghost Town Games Ltd. | Party Game | 728880 | 103341 |
| Papers, Please | 08/08/2013 | Lucas Pope | Puzzle de Lógica / Física | 239030 | 2935 |
| Portal | 10/10/2007 | Valve | Puzzle de Lógica / Física | 400 | 71 |
| Portal 2 | 19/04/2011 | Valve | Puzzle de Lógica / Física | 620 | 72 |
| Professor Layton and the Curious Village | 15/02/2007 | LEVEL-5 | Puzzle de Lógica / Física, Point-and-Click |  | 1397 |
| Scam With Your Friends | 15/10/2026 | JakeHub | Party Game |  | 418295 |
| Scribblenauts Unlimited | 20/11/2012 | 5th Cell Media | Puzzle de Lógica / Física | 218680 | 2943 |
| Scribblenauts Unmasked: A DC Comics Adventure | 24/09/2013 | 5th Cell Media | Puzzle de Lógica / Física | 249870 | 5033 |
| Slay the Spire | 23/01/2019 | Mega Crit | Card Game (CCG/TCG), Roguelike / Roguelite | 646570 | 40477 |
| Slay the Spire 2 | 05/03/2026 | Mega Crit | Card Game (CCG/TCG), Roguelike / Roguelite |  | 296831 |
| Super Mario Party Jamboree | 17/10/2024 | Nintendo Cube | Party Game |  | 306148 |
| Tabletop Simulator | 05/06/2015 | Berserk Games | Card Game (CCG/TCG), Party Game | 286160 | 8351 |
| Tetris 99 | 13/02/2019 | Arika | Puzzle de Lógica / Física, Battle Royale |  | 115282 |
| Tetris Effect: Connected | 18/08/2021 | Monstars Inc. | Puzzle de Lógica / Física | 1003590 | 135999 |
| The Escapists | 13/02/2015 | Mouldy Toof Studios | Puzzle de Lógica / Física | 298630 | 9241 |
| The Escapists 2 | 21/08/2017 | Team17 | Puzzle de Lógica / Física |  | 25653 |
| The Jackbox Party Pack | 26/11/2014 | Jackbox Games, Inc. | Party Game | 331670 | 11529 |
| The Jackbox Party Pack 10 | 19/10/2023 | Jackbox Games, Inc. | Party Game | 2216830 | 243869 |
| The Jackbox Party Pack 2 | 13/10/2015 | Jackbox Games, Inc. | Party Game | 397460 | 19081 |
| The Jackbox Party Pack 3 | 18/10/2016 | Jackbox Games, Inc. | Party Game | 434170 | 19082 |
| The Jackbox Party Pack 4 | 19/10/2017 | Jackbox Games, Inc. | Party Game | 610180 | 28213 |
| The Jackbox Party Pack 5 | 17/10/2018 | Jackbox Games, Inc. | Party Game | 774461 | 96213 |
| The Jackbox Party Pack 6 | 17/10/2019 | Jackbox Games, Inc. | Party Game | 1005300 | 125021 |
| The Jackbox Party Pack 7 | 15/10/2020 | Jackbox Games, Inc. | Party Game | 1211630 | 138375 |
| The Jackbox Party Pack 8 | 14/10/2021 | Jackbox Games, Inc. | Party Game | 1552350 | 144783 |
| The Jackbox Party Pack 9 | 20/10/2022 | Jackbox Games, Inc. | Party Game | 1850960 | 198560 |
| The Jackbox Party Starter | 30/06/2022 | Jackbox Games, Inc. | Party Game | 1755580 | 207095 |
| The Jackbox Survey Scramble | 24/10/2024 | Jackbox Games, Inc | Party Game | 2948640 | 318207 |
| Tricky Towers | 02/08/2016 | WeirdBeard | Puzzle de Lógica / Física, Party Game | 437920 | 21623 |
| UNO | 03/01/2017 | Ubisoft Entertainment | Card Game (CCG/TCG) | 470220 | 81358 |
| Unpacking | 02/11/2021 | Witch Beam | Puzzle de Lógica / Física | 1135690 | 115843 |
| Unrailed! | 23/09/2020 | Indoor Astronaut | Party Game, Puzzle de Lógica / Física | 1016920 | 115201 |
| Untitled Goose Game | 23/09/2020 | House House | Puzzle de Lógica / Física | 837470 | 72813 |
| Worst Class Ever | 10/11/2026 | Funcore Games | Party Game |  | 427100 |
| Yu-Gi-Oh! Master Duel | 19/01/2022 | KONAMI | Card Game (CCG/TCG) |  | 159298 |

### Música e Ritmo (1)

| Jogo | Lançamento | Desenvolvedora | Estilos | Steam | IGDB |
|---|---|---|---|---|---|
| Rhythm Doctor | 06/12/2025 | 7th Beat Games | Dança e Precisão | 774181 | 27907 |
