# GameStar web (demo de apresentação)

Protótipo da versão web, feito a partir do design em
`GameStar recomendações, badges, loja e web app-selection.pdf`. **Tudo local:** não fala
com a API nem precisa de internet. Os dados ficam no próprio navegador (localStorage).

## Como abrir

Dê dois cliques em `index.html` (abre no navegador). Para a apresentação, use a janela
com pelo menos 1280 px de largura; em tela estreita ele vira o layout de celular.

## O que funciona

- **Catálogo:** os 217 jogos do catálogo da Steam (`data.js`), com a mesma busca
  inteligente do app (sigla como `tlou`, sem acento, erro pequeno como `resident evel`)
  e filtro por gênero.
- **Criar conta e entrar:** a conta fica só neste navegador. Nome de usuário diferencia
  maiúsculas; e-mail não. Senha com pelo menos 8 caracteres.
- **Atalho secreto:** na tela de login, clique no texto **"Versão de testes · 0.2.0-beta"**
  (canto de baixo, à esquerda) para entrar direto como Bernardo, sem conta.
- **Comentar:** na página de qualquer jogo, escolha a nota (estrelas), escreva (título e
  texto são opcionais), marque spoiler se precisar e clique em **Publicar**. O comentário
  aparece no jogo e no Feed, e entra na nota da comunidade. Publicar de novo atualiza o
  seu; **Excluir** apaga.
- **Perfil:** nome e bio salvam; trocar senha funciona para contas criadas na demo.
- O resto (lista, amigos, loja, badges) é só troca de telas com dados de exemplo.

Para zerar tudo (contas e comentários), limpe os dados do site no navegador ou rode
`localStorage.clear()` no console.

## Telas (rotas)

| Rota | Tela |
|---|---|
| `#/` | Página inicial (landing) |
| `#/login`, `#/cadastro` | Entrar e criar conta |
| `#/catalogo` | Catálogo de jogos |
| `#/feed` | Feed de comentários da comunidade |
| `#/para-voce` | Recomendações |
| `#/lista` | Minha lista |
| `#/amigos` | Amigos e pedidos |
| `#/loja` | Loja de badges |
| `#/perfil` | Meu perfil (dados, privacidade, senha) |
| `#/badges` | Minhas badges (tocar numa conquistada mostra a barra Cancelar/Salvar) |
| `#/jogo/hades` | Página do jogo (troque `hades` pelo id de outro jogo de `data.js`) |
| `#/u/rafa` | Perfil privado de quem ainda não é amigo |

Sem login, as telas internas mandam para `#/login`.
