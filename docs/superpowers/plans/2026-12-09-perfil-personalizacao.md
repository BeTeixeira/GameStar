# Plano de ação: foto, personalização, perfil público e cartão de compartilhamento

Data: 09/12/2026. Branch: `feat/perfil-personalizacao`.
Status: Etapas 0 a 4 implementadas na branch; falta o teste manual das Etapas 2, 3 e 4.

Materiais recebidos (em `Downloads`):

- `temas.ts` e `temas-cores.md`: 15 temas, com as cores e o estilo do botão de cada um.
- `gamestar-perfil-app.zip`, com:
  - 29 bordas em PNG (1x, 2x e 3x);
  - 35 estilos de nome com fonte, cor, degradê, brilho e sombra;
  - 12 combinações;
  - os componentes `AvatarWithBorder` e `StyledName`.
- 3 moldes do cartão de análise: story (1080×1920), feed (1080×1350) e link (1200×630).

## Como está hoje

| Parte | Hoje |
|---|---|
| Foto e capa | Envia a imagem inteira, sem ajuste. O recorte do celular foi desligado porque transforma GIF em imagem parada. A capa tem 120 px de altura e é cortada para preencher, por isso parece com zoom. |
| Tema | Um só, o Ultravioleta (`src/theme/colors.ts`). Todas as telas leem as cores de `useAppTheme()`, então trocar o tema não exige refazer as telas. |
| Bordas e nomes | As abas existem na loja, mas estão marcadas como "em desenvolvimento". A loja de badges já funciona, com itens resgatados, itens equipados e a fase de testes grátis (`TEST_PHASE_FREE`). |
| Perfil visto por outros | `perfil-publico/[id].tsx` mostra capa pequena, foto ao lado do nome, bio, badges, 3 números, amizade e comentários. A lista de jogos (jogando, zerados etc.) só existe para o próprio usuário (`GET /library`). |
| Compartilhar | Não existe. |

## Etapas

Cada etapa vira um PR próprio, testado no celular antes do próximo.

### Etapa 0: APK base com as bibliotecas nativas

Junta numa única build tudo o que é nativo, para as etapas seguintes saírem só por EAS Update:

- `expo-linear-gradient`: degradê dos botões e dos nomes;
- `@react-native-masked-view/masked-view`: nome com degradê;
- `react-native-gesture-handler`: pinça e arrasto no ajuste da foto;
- `react-native-view-shot`: transforma o cartão em imagem;
- `expo-sharing`: abre o "Compartilhar" do Android.

As fontes (`@expo-google-fonts/*`) não são nativas: entram por EAS Update e cada fonte só é carregada quando aparece na tela, para o app não ficar pesado.

**Publicação:** APK novo (`eas build --profile preview`). Quem estiver com o APK antigo não recebe os updates seguintes até instalar o novo.

### Etapa 1: ajuste da foto e da capa

- **Ajustar sem recortar o arquivo.** O app guarda o enquadramento (posição e zoom) junto com a imagem, e a imagem original continua no servidor. Assim o GIF continua animado e dá para reajustar depois sem enviar de novo.
- **Tela "Ajustar foto".** Abre depois de escolher a imagem e também pelo toque longo:
  - arrasta com um dedo e dá zoom com dois;
  - prévia redonda para a foto e retangular para a capa;
  - botões Salvar e Cancelar.
- **Capa com menos zoom.** A capa passa da altura fixa de 120 px para a proporção 3:2, cerca de 260 px num celular comum. O enquadramento inicial mostra a imagem inteira na largura.
- O enquadramento vale em todos os lugares que mostram a foto: perfil, perfil público, feed, amigos e comentários.
- **Backend:**
  - colunas `avatar_crop` e `banner_crop` em `users`, em JSON: `{x, y, zoom}`;
  - migração Alembic;
  - `PATCH /users/me` aceita os dois campos;
  - `PublicProfile` devolve os dois;
  - testes de integração.

**Publicação:** deploy no Render + EAS Update.

### Etapa 2: personalização (tema, borda e nome)

- **Dados.** Os arquivos recebidos entram como estão:
  - `src/data/temas.ts`;
  - `src/data/personalizacao.ts` (catálogo de bordas, nomes e combinações);
  - `assets/borders/` (as imagens);
  - `AvatarWithBorder` e `StyledName` adaptados ao padrão do projeto: `expo-image` e cores do tema.
- **Tema:**
  - `ThemeContext` passa a ter vários temas;
  - as cores novas são traduzidas para os nomes que o app já usa: `line` vira `cardBorder`, `textMuted` vira `textSecondary` etc.;
  - um componente de botão novo desenha degradê, borda e sombra conforme o tema.
  - Os temas claros (Claro e Sakura) exigem revisar os textos brancos fixos e a barra de status.
- **Borda:** aparece em volta da foto no perfil e no perfil público. No feed e em listas pequenas fica só a foto: asas e chifres cobririam o texto.
- **Nome:** o nome com estilo aparece no perfil e no perfil público. Fontes de terror e de pixel ficam ilegíveis em tamanho pequeno, então não são usadas nas listas.
- **Loja:** todos os itens (inclusive os marcados como "Conquista" no pacote) são da loja.
  - abas **Temas**, **Bordas**, **Nomes** e **Combos** prontas, com prévia ao vivo;
  - resgatar e equipar funcionam como nas badges;
  - na fase de testes, tudo grátis.
- **Tela "Personalizar"** no perfil, com tudo o que a pessoa já tem e o que está equipado.
- **Backend:**
  - tabela `user_cosmetics` (`user_id`, tipo, `item_id`) para os itens resgatados;
  - colunas `theme_id`, `border_id` e `name_style_id` em `users` para o que está equipado;
  - o servidor guarda a lista de ids válidos e o nível de cada um (grátis, loja ou conquista), do mesmo jeito que as categorias;
  - rotas `GET /cosmetics/me`, `POST /cosmetics/{tipo}/{id}` (resgatar) e `PUT /cosmetics/me/equipped`;
  - `PublicProfile` devolve o que está equipado;
  - migração e testes.
- **Limites conhecidos do pacote:**
  - as bordas são imagens paradas;
  - na borda Saturno, a parte de trás do anel passa por cima da foto; o certo é separar em duas imagens;
  - o contorno de letra não existe no React Native, então os estilos Quadrinhos usam só a sombra.

**Publicação:** deploy no Render + EAS Update (depois da Etapa 0).

### Etapa 3: perfil visto por outros

- **Mesmo visual do seu perfil:**
  - capa 3:2 já ajustada;
  - foto centralizada sobre a capa, com a borda;
  - nome com estilo, bio, badges e números.
- **Tema do dono:** a página do perfil aparece com as cores do tema que o dono escolheu.
- **Jogos em destaque:** a pessoa escolhe até 3 jogos para ficarem no topo do perfil.
  - Ela escolhe no próprio perfil, entre os jogos da lista dela ou do catálogo.
  - Backend: coluna `featured_game_ids` (JSON, na ordem) em `users`, a rota `PUT /users/me/featured` e o campo `featured_game_ids` no perfil público.
  - Visual (proposta): bloco "Em destaque" logo abaixo do nome, com 3 capas lado a lado no formato da capa do jogo (2:3). Embaixo de cada capa, o nome do jogo e um selo: a nota que o dono deu ou o status da lista (ex.: "Jogando"). Tocar na capa abre o jogo.
  - Edição (no próprio perfil): botão "Editar" no bloco; casas numeradas 1º, 2º e 3º; casa vazia com "+ Adicionar"; busca nos jogos da lista do dono; "x" para tirar; setas para mudar a ordem. Sem destaques, o bloco não aparece para os outros.
- **Listas da pessoa, numa tela à parte:**
  - no perfil, um botão "Ver lista de jogos", com o total de jogos, abre a tela "Jogos de <nome>";
  - nessa tela ficam as abas Jogando, Zerados, Quero jogar e Não gostei, com uma grade de capas, e tocar num jogo abre a página dele;
  - backend: `GET /library/users/{id}`;
  - nova opção de privacidade "Esconder minhas listas" (coluna `hide_library` em `users`), que só vale com o perfil privado, como a de esconder comentários. Com ela ligada, o botão não aparece.
- **Análises em evidência:** logo abaixo dos destaques e do botão da lista, as análises da pessoa aparecem como cards: capa pequena, nome do jogo, estrelas, data, texto, curtidas e respostas. Os números do topo ficam numa linha só (seguidores, análises e média).
- Ordem da tela: capa → foto e nome → Em destaque → Ver lista de jogos → Análises.

**Publicação:** deploy no Render + EAS Update.

### Etapa 4: cartão de compartilhamento de análise

- Botão **Compartilhar** na análise. O app monta o cartão no formato dos moldes:
  - capa do jogo;
  - nome do jogo;
  - nota grande e estrelas;
  - trecho da análise, cortado com "[...]" quando passa do tamanho;
  - foto e nome de quem avaliou;
  - "Descubra e avalie jogos no GameStar".
- **Formatos:**
  - **Story** (1080×1920): capa grande no topo; para Instagram e WhatsApp Status;
  - **Feed** (1080×1350): capa à esquerda e nota ao lado.
- A pessoa escolhe o formato numa prévia, e o app gera a imagem e abre o "Compartilhar" do Android.
- As cores do cartão vêm de 6 degradês (`src/data/shareGradients.ts`), sorteados a cada cartão; "Trocar cores" passa para o próximo.
- Ao publicar uma avaliação, aparece "Avaliação publicada!" com o botão Compartilhar. Cada avaliação da própria pessoa tem um ícone de compartilhar (página do jogo, "Ver como os outros me veem" e a lista de análises do especialista).
- Só aparece nas análises da própria pessoa.
- **Formato link** (1200×630): é a imagem que aparece quando alguém cola um link no WhatsApp ou no Discord. Ele precisa de uma página na web com o endereço da análise, então fica para depois (veja a pergunta 5).
- **Backend:** nada novo nos formatos story e feed.

**Publicação:** EAS Update (depois da Etapa 0).

## Ordem sugerida

Etapa 0 → 1 → 2 → 3 → 4. A Etapa 4 pode vir logo depois da 0 se o compartilhamento for prioridade, porque ela não depende das outras.

## Decisões (09/12/2026)

1. **Tema:** muda o app do dono e também o perfil dele: quem abre o perfil vê a página com as cores do tema escolhido pelo dono.
2. **Itens de "Conquista":** tudo vira item de loja (resgate/compra na loja), como os demais. Na fase de testes, grátis.
3. **Jogos em destaque:** 3 jogos.
4. **Listas no perfil público:** as 4 listas (Jogando, Zerados, Quero jogar, Não gostei) ficam numa tela à parte, aberta pelo botão "Ver lista de jogos"; as análises ficam em evidência no perfil. Ao deixar o perfil privado, uma opção esconde as listas, do mesmo jeito que a opção que hoje esconde os comentários.
5. **Cartão:** só a própria análise. Formato link fica para depois.
6. **Capas:** o cartão usa a capa do jogo que já está no app (`cover_image_url`). Não há capas prontas de perfil.
