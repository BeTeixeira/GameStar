# Feed de comentários (estilo Reels) — design

Aprovado pelo usuário em 2026-11-30/12-01.

## Por quê

Mostrar aos usuários comentários avulsos de outras pessoas, um por tela, para descobrir
opiniões e jogos. Na fase de testes há poucos comentários, então o feed precisa durar e
incentivar comentários novos. No futuro a recomendação substitui o sorteio.

## O que é

- Aba "Feed" (ícone `albums-outline`) logo após o Catálogo, nas contas normal e moderador.
  "Minha lista" vira "Lista" para caber.
- Uma tela por item, rolagem vertical com encaixe (paging). Capa 2:3 + nome do jogo em cima;
  comentário em destaque no centro/baixo: foto, nome, selo de especialista, nota em estrelas,
  título da análise (especialista) e texto cortado com "ver mais".
- Toques: nome → `/perfil-publico/{id}`; capa/nome do jogo → `/jogo/{id}`; denunciar → ReportModal.
- Entram só comentários com texto, de contas ativas, que não são do próprio usuário.
  (Comentários removidos pela moderação já são apagados.)
- Quando acaba: cartão "Você viu tudo por enquanto" e o feed recomeça com outra semente.
- Convites (opcionais, interruptor "Convites" no topo do Feed, ligado por padrão, salvo no
  aparelho): cartão "Ninguém comentou X ainda / Qual sua nota?" com estrelas; ao tocar, salva
  a nota (POST /reviews) e oferece "Escrever comentário" → página do jogo.

## Não é

Curtidas, comentários da Steam, comentários inventados, histórico de vistos no banco,
aba para especialista/admin.

## Abordagens

- **A — sorteio com semente na API (escolhida):** `GET /api/v1/feed?seed=&page=&invites=`;
  ordem fixa por semente, 10 comentários por página, sem repetir na sessão.
- B — app baixa tudo e embaralha: não escala.
- C — tabela de vistos por usuário: mais trabalho e escrita a cada rolagem; não compensa agora.

## Como (decisões)

- API: ids elegíveis (ordenados por id) embaralhados com `random.Random(seed)`; página =
  fatia de 10; carrega os comentários com autor e jogo. Convites: jogos sem avaliação do
  usuário, os sem nenhum comentário primeiro (cada grupo embaralhado com a semente);
  um convite depois do 5º e do 10º comentário da página, e um no fim da última página.
- Resposta: `{items: [{kind: "review", review} | {kind: "invite", game}], has_more}`.
- `ReviewResponse` ganha `avatar_url` do autor.
- Publicação: deploy no Render (sem migração) + EAS Update.
