// GameStar web: demo de apresentação. Tudo local: nenhuma chamada à API nem à internet.
// Rotas com # (troca de telas), catálogo de data.js, e conta, sessão e comentários
// guardados no localStorage do navegador. Telas: landing, login, catálogo, feed, para
// você, lista, amigos, loja, perfil, badges, página do jogo e perfil de outra pessoa.

// ── Ícones (traço simples, 20px) ──────────────────────────
const ICONS = {
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  feed: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  library: '<path d="M4 4h3v16H4zM9 4h3v16H9z"/><path d="M14.5 4.6l2.9-.8 3.6 15.6-2.9.8z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.7c2 .7 3.2 2.5 3.5 5.3"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 1.6-2.5 1.8-2.5.7-2.5 1.9 1.1 2 2.5 2 2.5-.8 2.5-2"/>',
};
const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
const starIcon = (size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor">${ICONS.star}</svg>`;

// ── Utilidades ────────────────────────────────────────────
// Escapa o que a pessoa digitou antes de ir para o HTML (comentário, nome, bio).
const esc = (text) =>
  String(text ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
// Número fixo a partir de um texto: a mesma cor e as mesmas notas a cada abertura.
function hashOf(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
const fmt = (n) => n.toFixed(1).replace(".", ",");
const starsText = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const dateText = (iso) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

// ── Dados guardados no navegador (localStorage) ───────────
const db = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem("gamestar." + key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem("gamestar." + key, JSON.stringify(value));
  },
};

// ── Jogos: os 217 do catálogo (data.js) ───────────────────
// Os jogos de destaque têm sinopse e cores escolhidas à mão; os outros ganham capa e
// notas geradas a partir do id.
const FEATURED = {
  hades: { genre: "Roguelike · Ação", exp: 4.9, c: ["#8f1d1d", "#f97316"], synopsis: "Desafie o deus da morte enquanto tenta escapar do Mundo Inferior. A cada tentativa você fica mais forte, descobre novas armas e avança na história." },
  celeste: { genre: "Plataforma · Indie", exp: 4.8, c: ["#4c2a85", "#ec4899"], synopsis: "Ajude Madeline a escalar a montanha Celeste enquanto enfrenta os próprios demônios. Plataforma precisa, com uma história sobre ansiedade." },
  "hollow-knight": { genre: "Metroidvania · Indie", exp: 4.9, c: ["#1e2a4a", "#6366f1"], synopsis: "Explore Hallownest, um reino de insetos em ruínas, com combate desafiador e um mapa enorme cheio de segredos." },
  "dead-cells": { genre: "Roguelike · Metroidvania", exp: 4.6, c: ["#6d28d9", "#d946ef"], synopsis: "Um castelo que muda a cada morte. Ação rápida, armas variadas e progressão entre as tentativas." },
  "stardew-valley": { genre: "Simulação · Indie", exp: 4.7, c: ["#0f766e", "#22c55e"], synopsis: "Herde a fazenda do avô, plante, pesque, faça amizades na cidade e descubra os segredos do vale." },
  "clair-obscur-expedition-33": { genre: "RPG · Turnos", exp: 4.9, c: ["#1e3a8a", "#a78bfa"], synopsis: "Lidere a Expedição 33 contra a Pintora, num RPG por turnos com reflexos em tempo real e direção de arte marcante." },
  "resident-evil-4": { genre: "Terror · Ação", exp: 4.7, c: ["#14532d", "#b91c1c"], synopsis: "Leon S. Kennedy vai à Espanha resgatar a filha do presidente. Remake com combate mais tenso e atmosfera renovada." },
  balatro: { genre: "Roguelike · Cartas", exp: 4.7, c: ["#7f1d1d", "#2563eb"], synopsis: "Monte mãos de pôquer e combine curingas para multiplicar a pontuação. Cada partida é diferente." },
  "ori-and-the-will-of-the-wisps": { genre: "Plataforma · Aventura", exp: 4.8, c: ["#0e7490", "#a5f3fc"], synopsis: "Uma aventura de plataforma emocionante num mundo pintado à mão, com combate e exploração." },
  "hogwarts-legacy": { genre: "RPG · Mundo aberto", exp: 4.4, c: ["#3b2a12", "#d4a017"], synopsis: "Viva como estudante de Hogwarts nos anos 1800, aprenda feitiços e explore o castelo e as Terras Altas num mundo aberto." },
};

const genreWords = (list) => {
  const words = list.map((g) => (g === "RPG" ? g : g.toLowerCase()));
  return words.length > 1 ? words.slice(0, -1).join(", ") + " e " + words.at(-1) : words[0];
};

const GAMES = (window.CATALOG || [])
  .map(([id, title, genres, dev, year]) => {
    const h = hashOf(id);
    const hue = h % 360;
    const featured = FEATURED[id];
    genres = genres || [];
    dev = dev || "Desenvolvedora independente";
    return {
      id, title, genres, dev, year,
      genre: genres.join(" · ") || "Jogo",
      exp: 3.6 + ((h >>> 8) % 13) / 10,
      // votos base de 5★ a 1★; os comentários feitos na demo somam a esses
      votes: featured ? [30 + (h % 15), 4 + ((h >>> 4) % 9), 1 + ((h >>> 8) % 3), (h >>> 12) % 2, 0] : [(h % 9) + 3, ((h >>> 4) % 7) + 3, ((h >>> 8) % 4) + 1, (h >>> 12) % 2, 0],
      c: [`hsl(${hue} 50% 26%)`, `hsl(${(hue + 45) % 360} 70% 52%)`],
      synopsis: `${title} é um jogo de ${genres.length ? genreWords(genres) : "vários estilos"} da ${dev}${year ? `, lançado em ${year}` : ""}. Veja o que a comunidade achou e deixe a sua avaliação.`,
      featured: !!featured,
      ...featured,
    };
  })
  // destaques primeiro, o resto em ordem alfabética
  .sort((a, b) => b.featured - a.featured || a.title.localeCompare(b.title, "pt-BR"));
const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));
const GENRES = ["Todos", "Ação", "Aventura", "Indie", "RPG", "Estratégia", "Simulação", "Casual"];

const LIBRARY = [
  { id: "hades", status: "completo", note: "“Muito bom, cada run é diferente.”" },
  { id: "celeste", status: "completo", note: "“Difícil e emocionante.”" },
  { id: "hollow-knight", status: "jogando", note: "Sem análise ainda." },
  { id: "dead-cells", status: "depois", note: "Sem análise ainda." },
  { id: "stardew-valley", status: "jogando", note: "“Perdi a noção do tempo.”" },
  { id: "resident-evil-4", status: "naogostei", note: "“Não curti a jogabilidade.”" },
];
const STATUS = { completo: "COMPLETO", jogando: "JOGANDO", depois: "JOGAR DEPOIS", naogostei: "NÃO GOSTEI" };

const FRIENDS = [
  { user: "marina", name: "Marina", color: "#ec4899", expert: "Jornalista" },
  { user: "lucas", name: "Lucas", color: "#0e7490" },
  { user: "caue", name: "Cauê", color: "#f97316" },
  { user: "julia", name: "Júlia", color: "#8b5cf6" },
  { user: "rafa", name: "Rafa", color: "#22c55e", private: true, pending: true },
  { user: "bia", name: "Beatriz", color: "#c026d3" },
];
const FRIEND = Object.fromEntries(FRIENDS.map((f) => [f.user, f]));

const BADGES = [
  { id: "30_primeira_avaliacao", name: "Primeira avaliação", owned: true },
  { id: "04_conta_1ano", name: "1 ano de conta", owned: true },
  { id: "09_avaliacoes_25", name: "25 jogos avaliados", owned: true },
  { id: "27_sequencia_7", name: "Sequência 7 dias", owned: true },
  { id: "15_beta_tester", name: "Beta tester", owned: true },
  { id: "16_fundador", name: "Fundador", owned: true },
  { id: "31_primeiro_amigo", name: "Primeiro amigo", owned: true },
  { id: "10_avaliacoes_50", name: "50 jogos avaliados", owned: false, rule: "Avaliar 50 jogos diferentes." },
  { id: "05_conta_2anos", name: "2 anos de conta", owned: false, rule: "Completar 2 anos desde a criação da conta." },
  { id: "45_genero_indie", name: "Amante de indies", owned: false, rule: "Avaliar 10 jogos indie." },
  { id: "32_moderador", name: "Moderador", owned: false, rule: "Entregue a quem modera a comunidade." },
  { id: "33_especialista", name: "Especialista", owned: false, rule: "Ter uma conta especialista aprovada." },
  { id: "01_natal_arvore", name: "Natal", owned: false, rule: "Participe do evento de Natal para desbloquear.", period: "1 a 25 de dezembro" },
  { id: "06_halloween_abobora", name: "Halloween", owned: false, rule: "Participe do evento de Halloween para desbloquear.", period: "1 a 31 de outubro" },
];
const BADGE = Object.fromEntries(BADGES.map((b) => [b.id, b]));
const STORE = [
  { id: "18_cosm_cristal", name: "Cristal", price: 400 },
  { id: "20_cosm_raio", name: "Raio", price: 400 },
  { id: "23_cosm_lua", name: "Lua", price: 600 },
  { id: "24_cosm_sol", name: "Sol", price: 600 },
  { id: "25_cosm_coracao", name: "Coração", price: 500 },
];
const badgeImg = (id, owned = true) => `assets/badges/${owned ? "" : "gray/"}${id}.png`;

// ── Busca inteligente (mesma lógica do app: mobile/src/utils/gameSearch.ts) ──
// Sigla ("tlou"), palavras fora de ordem, sem acento, número romano e erro pequeno
// de digitação ("resident evel"). Desenvolvedora e gênero contam com peso menor.
const ROMAN = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
const SCORE = { exact: 120, starts: 110, phrase: 100, acronym: 90, words: 70, fuzzy: 50, other: 30 };
const normalize = (text) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const rawTokens = (text) => normalize(text).split(" ").filter(Boolean);
const tokens = (text) => rawTokens(text).map((t) => ROMAN[t] ?? t);
const isNumber = (t) => /^\d+$/.test(t);
const initials = (list) => list.filter((t) => !isNumber(t)).map((t) => t[0]).join("");

function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
const allowedErrors = (word) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);
function wordMatch(query, word) {
  if (isNumber(query) || isNumber(word)) return query === word ? 1 : 0;
  if (word.startsWith(query)) return 1;
  const errors = allowedErrors(query);
  if (errors === 0) return 0;
  return editDistance(query, word) <= errors || editDistance(query, word.slice(0, query.length)) <= errors ? 0.6 : 0;
}
function allWords(queryWords, textWords) {
  let total = 0;
  for (const q of queryWords) {
    const best = Math.max(0, ...textWords.map((w) => wordMatch(q, w)));
    if (best === 0) return 0;
    total += best;
  }
  return total / queryWords.length;
}
function titleScore(queryText, queryWords, title) {
  const words = tokens(title);
  const joined = words.join(" ");
  if (joined === queryText) return SCORE.exact;
  if (joined.startsWith(queryText)) return SCORE.starts;
  if (` ${joined}`.includes(` ${queryText}`)) return SCORE.phrase;
  const [first, ...rest] = queryWords;
  const acronyms = [initials(words), initials(rawTokens(title))];
  const acronymHit = first.length >= 2 && !isNumber(first) &&
    acronyms.some((a) => a === first || (first.length >= 3 && a.startsWith(first)));
  if (acronymHit && (rest.length === 0 || allWords(rest, words) > 0)) return SCORE.acronym;
  const score = allWords(queryWords, words);
  return score === 1 ? SCORE.words : score > 0 ? SCORE.fuzzy : 0;
}
function otherScore(queryText, queryWords, game) {
  for (const field of [game.dev, game.genre]) {
    const words = tokens(field);
    if (` ${words.join(" ")}`.includes(` ${queryText}`)) return SCORE.other;
    if (queryWords.every((q) => words.some((w) => w.startsWith(q)))) return SCORE.other;
  }
  return 0;
}
function searchGames(items, query) {
  const queryWords = tokens(query);
  if (queryWords.length === 0) return items;
  const queryText = queryWords.join(" ");
  return items
    .map((item, index) => ({ item, index, score: Math.max(titleScore(queryText, queryWords, item.title), otherScore(queryText, queryWords, item)) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((r) => r.item);
}

// ── Conta local ───────────────────────────────────────────
// Demo: a conta só existe neste navegador. A senha é embaralhada só para não ficar
// legível no localStorage; não é segurança de verdade (o app real usa bcrypt na API).
const scramble = (password) => hashOf("gamestar-demo:" + password).toString(36);
const DEMO_USER = { username: "bernardo", name: "Bernardo", email: "bernardo@gamestar.demo", bio: "Fã de roguelikes" };
const users = () => db.get("users", []);
const saveUsers = (list) => db.set("users", list);
function currentUser() {
  const username = db.get("session", null);
  if (!username) return null;
  if (username === DEMO_USER.username) return { ...DEMO_USER, ...db.get("demo-profile", {}) };
  return users().find((u) => u.username === username) || null;
}
const userColor = (username) => `hsl(${hashOf(username) % 360} 65% 50%)`;
const asPerson = (u) => ({ user: u.username, name: u.name || u.username, color: userColor(u.username) });
function logout() {
  db.set("session", null);
  location.hash = "#/";
}

// ── Comentários locais ────────────────────────────────────
// Um por pessoa em cada jogo (como no app): publicar de novo atualiza o mesmo.
const comments = () => db.get("comments", []);
const saveComments = (list) => db.set("comments", list);
const commentsFor = (gameId) => comments().filter((c) => c.game === gameId);

// Nota da comunidade: votos base do jogo + notas dadas na demo
function communityScore(g) {
  const votes = [...g.votes];
  for (const c of commentsFor(g.id)) votes[5 - c.stars] += 1;
  const total = votes.reduce((a, b) => a + b, 0);
  const sum = votes.reduce((acc, n, i) => acc + n * (5 - i), 0);
  return { votes, total, avg: total ? sum / total : 0 };
}

// ── Peças de layout ───────────────────────────────────────
const cover = (g, style = "") =>
  `<div class="cover" style="background:linear-gradient(135deg,${g.c[0]},${g.c[1]});${style}"></div>`;
const avatar = (f, size = 40) =>
  `<div class="avatar" style="background:${f.color};width:${size}px;height:${size}px">${esc(f.name[0].toUpperCase())}</div>`;
const brand = () => `<a class="brand" href="#/">${starIcon()}<span>GameStar</span></a>`;
// Digitar aqui leva ao catálogo filtrado (em qualquer tela)
const searchBar = () =>
  `<label class="search">${icon("search", 16)}<input data-search value="${esc(catalogState.query)}" placeholder="Buscar jogos (ex.: tlou, hollow, resident evel)" /></label>`;
const catalogState = { query: "", genre: "Todos", limit: 24 };

const TABS = [
  ["catalogo", "Catálogo", "grid"],
  ["feed", "Feed", "feed"],
  ["para-voce", "Para você", "sparkle"],
  ["lista", "Lista", "library"],
  ["amigos", "Amigos", "users"],
  ["loja", "Loja", "bag"],
  ["perfil", "Perfil", "user"],
];

function shell(active, content) {
  const nav = TABS.map(
    ([path, label, ic]) =>
      `<a href="#/${path}" class="${path === active ? "active" : ""}">${icon(ic)}<span>${label}</span></a>`
  ).join("");
  const me = asPerson(currentUser());
  return `
    <header class="topbar">${brand()}<div class="spacer"></div>
      <a class="row small" href="#/perfil">${avatar(me, 28)}<span>${esc(me.name)}</span></a>
      <button class="btn sm" data-act="logout">Sair</button></header>
    <main class="page">${content}</main>
    <nav class="bottomnav">${nav}</nav>`;
}

// ── Telas ─────────────────────────────────────────────────
function landing() {
  const shelf = ["16_fundador", "15_beta_tester", "09_avaliacoes_25", "01_natal_arvore", "06_halloween_abobora", "27_sequencia_7"];
  return `
  <header class="topbar">${brand()}<div class="spacer"></div>
    <nav class="links"><a href="#recursos">Recursos</a><a href="#badges">Badges</a></nav>
    <a class="btn sm" href="#/login">Usar na web</a>
    <a class="btn sm primary" href="#/baixar">Baixar o app</a>
  </header>
  <div class="glow">
    <section class="hero">
      <div>
        <h1>Descubra o próximo jogo que combina com você.</h1>
        <p>Catálogo de jogos, avaliações da comunidade e sugestões feitas a partir do que você já jogou e gostou.</p>
        <div class="row wrap">
          <a class="btn primary" href="#/baixar">${icon("phone", 16)} Baixar o app</a>
          <a class="btn" href="#/login">${icon("monitor", 16)} Usar na web</a>
        </div>
        <a class="small" style="color:var(--accent-2);display:inline-block;margin-top:16px" href="#recursos">Ver como funciona ↓</a>
      </div>
      <div class="phone">
        <p style="font-weight:600;font-size:13px;margin-bottom:10px">Para você</p>
        <div class="card" style="overflow:hidden">${cover(GAME["dead-cells"], "height:70px;border-radius:0")}
          <div style="padding:10px"><b style="font-size:12px">Dead Cells</b>
          <p class="small" style="font-size:10px;color:var(--accent-2);margin-top:3px">Porque você deu nota 5 para Hollow Knight</p></div></div>
        ${["stardew-valley", "hogwarts-legacy"].map((id, i) => `
          <div class="card row" style="padding:8px;margin-top:8px">${cover(GAME[id], "width:28px;height:28px;border-radius:6px")}
            <b class="grow" style="font-size:11px">${GAME[id].title}</b><span style="font-size:10px">${["53%", "49%"][i]}</span></div>`).join("")}
      </div>
    </section>
  </div>
  <section class="section" id="recursos"><div class="section-inner">
    <h2 style="font-size:24px">O que você faz no GameStar</h2>
    <div class="features">
      <div class="card feature">${icon("star", 22)}<h3>Recomendações com motivo</h3><p>Cada sugestão diz por que apareceu, como "parecido com um jogo que você avaliou bem".</p></div>
      <div class="card feature">${icon("chat", 22)}<h3>Avalie e comente</h3><p>Dê sua nota aos jogos que você jogou e leia o que a comunidade e os especialistas pensam antes de comprar.</p></div>
      <div class="card feature">${icon("user", 22)}<h3>Perfil com a sua cara</h3><p>Exiba até três badges conquistadas, monte sua lista e escolha se o perfil é público ou só para amigos.</p></div>
    </div>
  </div></section>
  <section class="section" id="badges" style="background:var(--bg-2)"><div class="section-inner row wrap" style="justify-content:space-between;gap:30px">
    <div style="max-width:420px"><h2 style="font-size:24px">Badges por conquista e por evento</h2>
      <p class="muted small" style="margin-top:12px;line-height:1.6">Badges premiam quem avalia, participa e fica. Badges de evento, como Natal e Halloween, ficam disponíveis por tempo limitado, e as cosméticas saem na Loja.</p></div>
    <div class="row wrap" style="max-width:300px;gap:12px">${shelf.map((id) => `<div class="badge-tile"><img src="${badgeImg(id)}" alt="" /></div>`).join("")}</div>
  </div></section>
  <section class="section" style="text-align:center"><div class="section-inner">
    <h2 style="font-size:26px">Pronto para achar o seu próximo jogo?</h2>
    <p class="muted small" style="margin:10px 0 26px">Use no celular ou direto no navegador. A sua conta é a mesma nos dois.</p>
    <div class="features" style="grid-template-columns:1fr 1fr;text-align:left">
      <div class="card feature">${icon("phone", 22)}<h3>No celular</h3><p>App Android em fase de testes (versão 0.2.0-beta).</p><a class="btn primary sm" style="margin-top:16px" href="#/baixar">Baixar o app</a></div>
      <div class="card feature">${icon("monitor", 22)}<h3>No navegador</h3><p>Sem instalar nada: entre pelo computador e acesse seu catálogo, lista e perfil.</p><a class="btn sm" style="margin-top:16px" href="#/login">Usar na web</a></div>
    </div>
  </div></section>
  <footer class="footer"><span>GameStar, projeto acadêmico da UniOpet.</span><span>Feito por Bernardo Teixeira e Cauê Dobruski.</span></footer>`;
}

function download() {
  return `
  <header class="topbar">${brand()}</header>
  <main class="page" style="text-align:center;padding-top:80px">
    <div class="card pad" style="max-width:460px;margin:0 auto">
      ${icon("phone", 32)}
      <h2 style="margin:14px 0 8px">Baixar o app</h2>
      <p class="muted small" style="line-height:1.6">O app Android está em fase de testes. O APK fica na página de Releases do projeto no GitHub.</p>
      <div class="row" style="justify-content:center;margin-top:20px"><a class="btn" href="#/">Voltar</a><a class="btn primary" href="#/login">Usar na web</a></div>
    </div>
  </main>`;
}

function login(isRegister) {
  const dots = Array.from({ length: 14 }, (_, i) =>
    `<i class="star-dot" style="left:${(i * 37) % 95}%;top:${(i * 53) % 90}%"></i>`).join("");
  const title = isRegister ? "Criar conta" : "Entrar";
  const extra = isRegister
    ? `<div><label class="label">Nome de usuário</label><input class="input" name="username" placeholder="seu_nome" maxlength="20" autocomplete="off" /></div>`
    : "";
  const swap = isRegister
    ? `Já tem conta? <a href="#/login" style="color:var(--accent-2);font-weight:600">Entrar</a>`
    : `Não tem conta? <a href="#/cadastro" style="color:var(--accent-2);font-weight:600">Cadastre-se</a>`;
  return `
  <div class="login">
    <div class="left">${dots}
      ${brand()}
      <div>
        <h1>Avalie, descubra e <span class="hl">colecione</span> seus jogos.</h1>
        <p class="muted" style="margin:16px 0 22px;max-width:440px;line-height:1.5">Monte sua lista, escreva análises, siga amigos e ganhe badges pelo caminho.</p>
        <div class="row wrap"><span class="chip"><span style="color:var(--yellow)">★</span> Notas da comunidade</span><span class="chip"><span style="color:var(--accent-2)">★</span> Notas de especialistas</span><span class="chip"><span style="color:var(--accent-2)">★</span> Badges</span></div>
      </div>
      <!-- Atalho secreto da apresentação: clicar no texto da versão entra direto como Bernardo -->
      <p class="dim small" data-act="skip-login" style="cursor:default;user-select:none">Versão de testes · 0.2.0-beta</p>
    </div>
    <div class="right">
      <form data-form="${isRegister ? "register" : "login"}" novalidate>
        <div><h2 style="font-size:26px">${title}</h2><p class="muted small" style="margin-top:8px">${isRegister ? "Leva menos de um minuto. A conta fica só neste navegador." : "Bom te ver de novo."}</p></div>
        ${extra}
        <div><label class="label">Email</label><input class="input" name="email" type="email" placeholder="voce@email.com" /></div>
        <div><label class="label">Senha</label><input class="input" name="password" type="password" placeholder="${isRegister ? "Mínimo de 8 caracteres" : "••••••••"}" /></div>
        <p class="form-error" hidden></p>
        <button class="btn primary block" style="height:44px">${title}</button>
        <p class="muted small" style="text-align:center">${swap}</p>
      </form>
    </div>
  </div>`;
}

// Texto do comentário; com spoiler fica escondido até tocar
const commentBody = (c) => {
  const text = c.text ? `<p class="muted small" style="line-height:1.5;margin-top:6px;white-space:pre-line">${esc(c.text)}</p>` : "";
  if (!c.spoiler || !text) return text;
  return `<div class="spoiler" data-act="spoiler">Contém spoiler · toque para ver</div><div hidden>${text}</div>`;
};

function catalogGrid() {
  const { query, genre, limit } = catalogState;
  const byGenre = genre === "Todos" ? GAMES : GAMES.filter((g) => g.genres.includes(genre));
  const list = searchGames(byGenre, query);
  if (!list.length) {
    return `<div class="card pad" style="text-align:center"><b>Nenhum jogo encontrado</b>
      <p class="muted small" style="margin-top:6px">Tente outro nome, uma sigla (ex.: tlou) ou troque o gênero.</p></div>`;
  }
  const cards = list.slice(0, limit).map((g) => `
    <a class="card game-card" href="#/jogo/${g.id}">${cover(g)}
      <div class="body"><div class="title">${esc(g.title)}</div><div class="meta">${esc(g.genre)}</div>
      <div class="row small"><span style="color:var(--yellow)">★</span><b>${fmt(communityScore(g).avg)}</b></div></div></a>`).join("");
  const more = list.length > limit
    ? `<div style="text-align:center;margin-top:20px"><button class="btn" data-act="more-games">Ver mais (${list.length - limit} restantes)</button></div>`
    : "";
  return `<p class="dim small" style="margin-bottom:12px">${list.length} ${list.length === 1 ? "jogo" : "jogos"}</p>
    <div class="grid-games">${cards}</div>${more}`;
}

function catalog() {
  return shell("catalogo", `
    ${searchBar()}
    <h1 class="page-title">Catálogo</h1>
    <div class="pills">${GENRES.map((x) => `<button class="pill ${x === catalogState.genre ? "on" : ""}" data-act="genre" data-genre="${x}">${x}</button>`).join("")}</div>
    <div id="catalog-grid">${catalogGrid()}</div>`);
}

function feed() {
  const mine = comments()
    .slice()
    .sort((a, b) => b.at.localeCompare(a.at))
    .filter((c) => GAME[c.game])
    .map((c) => ({ f: { user: c.user, name: c.name, color: userColor(c.user) }, g: GAME[c.game], stars: c.stars, title: c.title, text: c.text, spoiler: c.spoiler, likes: 0, at: c.at }));
  const posts = [
    ...mine,
    { f: FRIEND.marina, g: GAME["clair-obscur-expedition-33"], stars: 5, title: "Obra-prima dos turnos", text: "Combate por turnos com reflexos em tempo real. A direção de arte é das mais bonitas do ano.", likes: 42 },
    { f: FRIEND.lucas, g: GAME.balatro, stars: 4, text: "Fiz uma run com flush infinito e perdi a tarde inteira. Viciante demais.", likes: 17 },
    { f: FRIEND.julia, g: GAME.celeste, stars: 5, text: "O capítulo do espelho me pegou.", spoiler: true, likes: 9 },
  ];
  return shell("feed", `
    <h1 class="page-title">Feed</h1>
    <p class="page-sub">O que a comunidade está comentando agora.</p>
    <div class="feed-list" style="margin-top:20px">${posts.map((p) => `
      <div class="card feed-item">${cover(p.g)}
        <div style="padding:14px 16px">
          <div class="row">${avatar(p.f, 30)}<b class="small">${esc(p.f.name)}</b>${p.f.expert ? '<span class="tag esp">ESPECIALISTA</span>' : ""}<span class="stars">${starsText(p.stars)}</span></div>
          <a href="#/jogo/${p.g.id}" style="display:block;margin:10px 0 4px;font-weight:600">${esc(p.g.title)}</a>
          ${p.title ? `<p style="font-weight:600;font-size:13px">${esc(p.title)}</p>` : ""}
          ${commentBody(p)}
          <div class="row dim small" style="margin-top:10px">${p.at ? `Publicado em ${dateText(p.at)}` : `${icon("heart", 14)} ${p.likes} acharam útil`}</div>
        </div></div>`).join("")}
    </div>`);
}

function forYou() {
  const more = [
    ["stardew-valley", "53%", "Parecido com Celeste"],
    ["hogwarts-legacy", "49%", "Em comum: mundo aberto"],
    ["clair-obscur-expedition-33", "47%", "Parecido com Ori and the Will of the Wisps"],
  ];
  return shell("para-voce", `
    <h1 class="page-title">Para você</h1>
    <p class="page-sub">Baseado nos jogos que você avaliou</p>
    <div class="pills"><span class="pill on">Para você</span><span class="pill">Populares</span><span class="pill">Parecidos com…</span></div>
    <div class="card" style="display:grid;grid-template-columns:1fr 1fr;overflow:hidden">
      ${cover(GAME["dead-cells"], "border-radius:0;min-height:190px")}
      <div style="padding:24px">
        <span class="tag jogando" style="height:24px">Melhor combinação: 59%</span>
        <h2 style="font-size:28px;margin:12px 0 6px">Dead Cells</h2>
        <p class="muted small">Roguelike · Metroidvania</p>
        <p class="small" style="margin:12px 0 18px">${icon("star", 14)} Porque você deu nota 5 para Hollow Knight</p>
        <div class="row"><a class="btn primary" href="#/jogo/dead-cells">Ver jogo</a><a class="btn" href="#/jogo/dead-cells">Já joguei</a></div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:18px;margin-top:20px;align-items:start">
      <div><p class="dim small" style="letter-spacing:.06em;margin-bottom:10px">MAIS PARA VOCÊ</p>
        ${more.map(([id, pct, why]) => `
          <a class="card row" style="padding:10px;margin-bottom:10px" href="#/jogo/${id}">${cover(GAME[id], "width:54px;height:54px")}
            <div class="grow"><b class="small">${GAME[id].title}</b><p class="muted" style="font-size:11px;margin:2px 0">${GAME[id].genre}</p><p style="font-size:11px;color:var(--accent-2)">${why}</p></div>
            <div style="text-align:center"><b style="font-size:20px;font-family:var(--display)">${pct}</b><p class="dim" style="font-size:10px">combina</p></div></a>`).join("")}
      </div>
      <div class="card pad" style="background:var(--surface-2)"><h3>Como escolhemos</h3>
        <p class="muted small" style="line-height:1.6">Misturamos o que é bem avaliado pela comunidade, jogos de gênero parecido com os que você curtiu e o que quem gosta dos mesmos jogos também avaliou bem.</p>
        <p class="small" style="margin:12px 0"><b>Já jogou algum?</b> Avalie para as sugestões ficarem melhores.</p>
        <a class="btn light block" href="#/lista">Avaliar jogos</a></div>
    </div>`);
}

function library() {
  const filters = ["Todos", "Completo", "Jogando", "Jogar depois", "Avaliado", "Não avaliado", "Não gostei"];
  return shell("lista", `
    ${searchBar()}
    <h1 class="page-title">Minha lista</h1>
    <p class="page-sub">Os jogos que você marcou e avaliou.</p>
    <div class="pills">${filters.map((x, i) => `<span class="pill ${i === 0 ? "on" : ""}">${x}</span>`).join("")}</div>
    <div class="lib-grid">${LIBRARY.map(({ id, status, note }) => `
      <a class="card lib-card" href="#/jogo/${id}">${cover(GAME[id])}
        <div class="body"><b>${GAME[id].title}</b><span class="muted" style="font-size:11px">${GAME[id].genre}</span>
        <span><span class="tag ${status}">${STATUS[status]}</span></span><span class="quote">${note}</span></div></a>`).join("")}
    </div>`);
}

function friends() {
  return shell("amigos", `
    ${searchBar()}
    <h1 class="page-title">Amigos</h1>
    <p class="page-sub">Siga quem joga igual a você.</p>
    <div class="pills"><span class="pill on">Amigos (12)</span><span class="pill">Pedidos (1)</span></div>
    <div class="card pad" style="margin-bottom:16px"><h3>Adicionar amigo</h3>
      <div class="row"><input class="input grow" placeholder="Nome de usuário do amigo" /><button class="btn primary">Enviar pedido</button></div></div>
    <div class="card pad" style="margin-bottom:16px"><h3>Pedidos recebidos</h3>${FRIENDS.filter((f) => f.pending).map((f) => `
      <div class="row">${avatar(f, 36)}<div class="grow"><b>${f.name}</b> <span class="muted small">@${f.user} quer ser seu amigo</span></div>
        <a class="btn sm" href="#/u/${f.user}">Ver perfil</a><button class="btn sm primary">Aceitar</button></div>`).join("")}</div>
    <div class="lib-grid">${FRIENDS.filter((f) => !f.pending).map((f) => `
      <div class="card row" style="padding:14px">${avatar(f)}
        <div class="grow"><div class="row" style="gap:8px"><b>${f.name}</b>${f.expert ? '<span class="tag esp">ESPECIALISTA</span>' : ""}</div><span class="muted small">@${f.user}</span></div>
        <a class="btn sm" href="#/u/${f.user}">Ver perfil</a></div>`).join("")}
    </div>`);
}

function store() {
  return shell("loja", `
    <div class="row" style="justify-content:space-between;margin-top:18px">
      <div><h1 class="page-title" style="margin:0">Loja</h1><p class="page-sub">Badges cosméticas para enfeitar o seu perfil.</p></div>
      <span class="chip" style="height:38px;font-size:13px">${icon("coin", 16)} <b>1.250</b> StarCoins</span>
    </div>
    <div class="card pad row" style="margin:20px 0;background:linear-gradient(120deg,#3b1d7a,#1d1734);border-color:#4c3a8c">
      <div class="grow"><p style="font-size:11px;letter-spacing:.08em;color:#ffe9a8;font-weight:700">FASE DE TESTES</p>
        <p style="font-weight:600;margin-top:4px">Todas as badges da loja estão grátis durante o beta.</p></div>
      <div class="badge-tile"><img src="${badgeImg("15_beta_tester")}" alt="" /></div>
    </div>
    <div class="grid-games">${STORE.map((b) => `
      <div class="card" style="padding:16px;text-align:center">
        <div class="badge-tile" style="width:84px;height:84px;margin:0 auto 10px"><img src="${badgeImg(b.id)}" style="width:62px;height:62px" alt="" /></div>
        <b>${b.name}</b><p class="dim small" style="margin:4px 0 12px"><s>${b.price} StarCoins</s> · grátis</p>
        <a class="btn primary sm block" href="#/badges">Resgatar grátis</a></div>`).join("")}
    </div>`);
}

function profile() {
  const shown = ["16_fundador", "15_beta_tester"];
  const u = currentUser();
  const me = asPerson(u);
  const reviews = comments().filter((c) => c.user === u.username).length;
  return shell("perfil", `
    ${searchBar()}
    <h1 class="page-title" style="margin-bottom:18px">Meu perfil</h1>
    <div class="profile-layout">
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card profile-card"><div class="banner"></div><div class="big-avatar" style="background:${me.color}">${esc(me.name[0].toUpperCase())}</div>
          <div style="padding:10px 18px 18px"><h3 style="margin:0">${esc(me.name)}</h3><p class="muted small">@${esc(u.username)}</p>
          ${u.bio ? `<p class="small" style="margin-top:8px">${esc(u.bio)}</p>` : ""}
          <div class="stats" style="margin-top:14px"><div class="stat"><b>${LIBRARY.length}</b>jogos</div><div class="stat"><b>${reviews}</b>${reviews === 1 ? "análise" : "análises"}</div><div class="stat"><b>${FRIENDS.filter((f) => !f.pending).length}</b>amigos</div></div></div></div>
        <div class="card pad"><h3>Minhas badges</h3>
          <div class="slots">${shown.map((id) => `<div class="slot" style="border-style:solid"><img src="${badgeImg(id)}" alt="" /></div>`).join("")}<div class="slot">Espaço livre</div></div>
          <a class="btn block" style="margin-top:14px" href="#/badges">Escolher badges</a></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card pad"><h3>Foto e fundo</h3><div class="row"><button class="btn sm">Trocar foto</button><button class="btn sm">Trocar fundo</button><span class="dim small">GIF animado também vale</span></div></div>
        <form class="card pad" data-form="profile"><h3>Dados pessoais</h3>
          <div class="form-grid">
            <div><label class="label">Nome</label><input class="input" name="name" maxlength="40" value="${esc(u.name || "")}" /></div>
            <div><label class="label">Nome de usuário</label><input class="input" value="${esc(u.username)}" disabled /></div>
            <div><label class="label">Email</label><input class="input" value="${esc(u.email)}" disabled /></div>
            <div><label class="label">Bio</label><input class="input" name="bio" maxlength="160" value="${esc(u.bio || "")}" /></div>
          </div>
          <p class="form-ok" hidden></p>
          <button class="btn primary" style="margin-top:16px">Salvar alterações</button></form>
        <div class="card pad"><h3>Notificações</h3>
          ${[["Solicitações de amizade", true], ["Comentários nas minhas avaliações", true], ["Recomendações de jogos", false]].map(([t, on]) => `
            <div class="setting-row"><span class="grow">${t}</span><label class="switch"><input type="checkbox" ${on ? "checked" : ""} /><span></span></label></div>`).join("")}</div>
        <div class="card pad"><h3>Privacidade</h3>
          <div class="setting-row"><div class="grow">Perfil privado<p class="dim" style="font-size:11px;margin-top:3px">Quem não é seu amigo não vê sua bio nem os comentários do seu perfil. Foto, fundo, nome e badges continuam aparecendo.</p></div><label class="switch"><input type="checkbox" /><span></span></label></div>
          <div class="setting-row"><div class="grow">Esconder também meus comentários nas páginas de jogos<p class="dim" style="font-size:11px;margin-top:3px">Ligue o perfil privado para usar esta opção. Sua nota continua contando na média.</p></div><label class="switch"><input type="checkbox" disabled /><span></span></label></div></div>
        <form class="card pad" data-form="password"><h3>Alterar senha</h3>
          <div class="form-grid"><div><label class="label">Senha atual</label><input class="input" name="current" type="password" /></div><div><label class="label">Nova senha</label><input class="input" name="next" type="password" placeholder="Mínimo de 8 caracteres" /></div></div>
          <p class="form-error" hidden></p><p class="form-ok" hidden></p>
          <button class="btn" style="margin-top:16px;color:var(--accent-2)">Atualizar senha</button>
          <p class="dim small" style="margin-top:10px">Ao trocar a senha, os outros aparelhos são desconectados.</p></form>
        <div class="card pad" style="border-color:#5b2733"><h3 style="color:var(--red)">Zona de perigo</h3>
          <div class="row"><button class="btn" data-act="logout">Sair da conta</button><button class="btn danger" data-act="delete-account">Excluir conta</button></div></div>
      </div>
    </div>`);
}

function badges(focusId) {
  const focus = BADGE[focusId] || BADGE["01_natal_arvore"];
  const shown = ["16_fundador"];
  const changed = location.hash.includes("?mudou");
  return shell("perfil", `
    <a class="row muted small" style="margin-top:6px" href="#/perfil">${icon("back", 16)} Voltar para o perfil</a>
    <h1 class="page-title">Minhas badges</h1>
    <p class="page-sub">7 de 14 desbloqueadas</p>
    <div class="badges-layout" style="margin-top:18px">
      <div>
        <div class="card pad"><p class="muted small" style="margin-bottom:12px">Exibidas no seu perfil (${shown.length + (changed ? 1 : 0)}/3)</p>
          <div class="slots">
            ${shown.map((id) => `<div class="slot" style="border-style:solid"><img src="${badgeImg(id)}" alt="" /><span class="x">✕</span></div>`).join("")}
            ${changed ? `<div class="slot" style="border-style:solid"><img src="${badgeImg("09_avaliacoes_25")}" alt="" /><span class="x">✕</span></div>` : '<div class="slot">Espaço livre</div>'}
            <div class="slot">Espaço livre</div></div></div>
        <div class="pills"><span class="pill on">Todas</span><span class="pill">Tenho</span><span class="pill">Faltam</span></div>
        <div class="badge-grid">${BADGES.map((b) => `
          <a class="badge-item ${b.owned ? "" : "locked"} ${shown.includes(b.id) ? "sel" : ""} ${b.id === focus.id ? "focus" : ""}"
             href="${b.owned ? "#/badges/" + b.id + "?mudou" : "#/badges/" + b.id}">
            <div class="badge-tile"><img src="${badgeImg(b.id, b.owned)}" alt="" />${b.owned ? "" : `<span class="lock">${icon("lock", 11)}</span>`}</div>${b.name}</a>`).join("")}
        </div>
      </div>
      <div class="card pad" style="position:sticky;top:76px">
        <div class="row" style="gap:16px"><div class="badge-tile" style="width:78px;height:78px"><img src="${badgeImg(focus.id, focus.owned)}" style="width:60px;height:60px" alt="" /></div>
          <div><h2 style="font-size:20px">${focus.name}</h2><span class="tag ${focus.owned ? "completo" : "jogando"}" style="margin-top:6px">${focus.owned ? "CONQUISTADA" : "BLOQUEADA"}</span></div></div>
        ${focus.period ? `<div class="setting-row" style="margin-top:12px"><span class="grow muted">Período</span><b class="small">${focus.period}</b></div>` : ""}
        <div class="setting-row"><div><span class="muted small">${focus.owned ? "Toque para colocar no perfil" : "Como desbloquear"}</span>
          <p class="small" style="margin-top:4px">${focus.owned ? "Escolha até 3 badges para aparecer no seu perfil e nos seus comentários." : focus.rule}</p></div></div>
      </div>
    </div>
    ${changed ? `<div class="save-bar"><p class="muted small" style="text-align:center;margin-bottom:8px">Você tem mudanças não salvas</p>
      <div class="row"><a class="btn grow" href="#/badges">Cancelar</a><a class="btn primary grow" href="#/perfil">Salvar</a></div></div>` : ""}`);
}

function game(id) {
  const g = GAME[id];
  if (!g) return notFound();
  const u = currentUser();
  const score = communityScore(g);
  const list = commentsFor(g.id).sort((a, b) => b.at.localeCompare(a.at));
  const mine = list.find((c) => c.user === u.username);
  const stars = mine ? mine.stars : 0;
  const picker = [1, 2, 3, 4, 5].map((n) =>
    `<button type="button" class="${n <= stars ? "on" : ""}" data-act="pick-star" data-n="${n}" aria-label="${n} estrela${n > 1 ? "s" : ""}">★</button>`).join("");
  const localComments = list.map((c) => `
    <div class="comment">${avatar({ name: c.name, color: userColor(c.user) }, 34)}<div class="grow">
      <div class="row" style="gap:8px"><span class="who">${esc(c.name)}</span>${c.user === u.username ? '<span class="tag jogando">VOCÊ</span>' : ""}<span class="stars">${starsText(c.stars)}</span></div>
      ${c.title ? `<p style="font-weight:600;font-size:13px;margin:6px 0 3px">${esc(c.title)}</p>` : ""}
      ${commentBody(c)}
      <div class="row dim" style="font-size:11px;margin-top:8px">${dateText(c.at)}${c.edited ? " · editado" : ""}
        ${c.user === u.username ? `<span class="spacer"></span><button class="link-btn" data-act="delete-comment" data-id="${c.id}">Excluir</button>` : ""}</div></div></div>`).join("");
  const seed = g.featured ? `
          <div class="comment">${avatar(FRIEND.marina, 34)}<div class="grow">
            <div class="row" style="gap:8px"><span class="who">Marina</span><span class="tag esp">ESPECIALISTA</span><span class="stars">★★★★★</span></div>
            <p style="font-weight:600;font-size:13px;margin:6px 0 3px">Um dos melhores do gênero</p>
            <p class="muted small">Combate fluido e história que evolui a cada tentativa. Trilha sonora incrível.</p>
            <p class="small" style="margin-top:6px"><b style="color:var(--green)">Prós:</b> combate, arte, narrativa<br /><b style="color:var(--red)">Contras:</b> pode ficar repetitivo</p>
            <div class="row dim" style="font-size:11px;margin-top:8px">12 de nov. de 2026 · ${icon("heart", 13)} 42 úteis</div></div></div>
          <div class="comment">${avatar(FRIEND.lucas, 34)}<div class="grow">
            <div class="row" style="gap:8px"><span class="who">Lucas</span><span class="stars">★★★★★</span></div>
            <p class="muted small" style="margin-top:6px">Difícil no começo, mas muito recompensador.</p>
            <div class="row dim" style="font-size:11px;margin-top:8px">03 de nov. de 2026 · ${icon("heart", 13)} 8 úteis</div></div></div>
          <div class="comment">${avatar(FRIEND.julia, 34)}<div class="grow">
            <div class="row" style="gap:8px"><span class="who">Júlia</span><span class="stars">★★★★☆</span></div>
            <div class="spoiler" data-act="spoiler">Contém spoiler · toque para ver</div><div hidden><p class="muted small" style="margin-top:6px">O final muda tudo o que você achava da história.</p></div></div></div>` : "";
  const empty = !seed && !list.length
    ? '<p class="muted small" style="text-align:center;padding:18px 0 4px">Ninguém comentou ainda. Seja a primeira pessoa!</p>'
    : "";
  const stars5 = (avg) => starsText(Math.round(avg));
  return shell("catalogo", `
    ${searchBar()}
    <a class="row muted small" style="margin:16px 0" href="#/catalogo">${icon("back", 16)} Voltar para o catálogo</a>
    <div class="game-layout">
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="game-hero" style="background:linear-gradient(135deg,${g.c[0]},${g.c[1]})">
          <div class="info"><h1>${esc(g.title)}</h1><p class="small" style="margin-top:6px">${[g.genre, g.dev, g.year].filter(Boolean).map(esc).join(" · ")}</p></div></div>
        <div class="card pad"><h3>Sinopse do jogo</h3><p class="muted small" style="line-height:1.6">${esc(g.synopsis)}</p></div>
        <div class="card pad"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Comentários e análises</h3>
            <span class="dim small">${list.length + (seed ? 3 : 0)} ${list.length + (seed ? 3 : 0) === 1 ? "comentário" : "comentários"}</span></div>
          <form class="card comment-form" data-form="comment" data-game="${g.id}" style="padding:14px;margin-top:14px;background:var(--bg-2)">
            <p class="muted small">${mine ? "Sua avaliação (publicar de novo atualiza)" : "Sua nota"}</p>
            <div class="star-pick" data-stars="${stars}">${picker}</div>
            <input class="input" name="title" maxlength="80" placeholder="Título (opcional)" value="${esc(mine?.title)}" style="margin-bottom:8px" />
            <textarea class="input" name="text" maxlength="2000" placeholder="Escreva seu comentário (opcional)">${esc(mine?.text)}</textarea>
            <label class="check"><input type="checkbox" name="spoiler" ${mine?.spoiler ? "checked" : ""} /> Contém spoiler</label>
            <p class="form-error" hidden></p>
            <div class="row" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn sm" data-act="cancel-comment">Cancelar</button><button class="btn sm primary">${mine ? "Atualizar" : "Publicar"}</button></div></form>
          ${localComments}${seed}${empty}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card pad"><h3>Na minha lista</h3><div class="status-btns">
          <button class="btn primary">COMPLETO</button><button class="btn">JOGANDO</button><button class="btn">JOGAR DEPOIS</button><button class="btn">NÃO GOSTEI</button></div>
          <p class="dim" style="font-size:11px;margin-top:10px">Toque no status marcado para remover da lista.</p></div>
        <div class="card pad"><h3>Notas</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="score-box"><span class="muted small">Comunidade</span><b>${fmt(score.avg)}</b><span class="stars">${stars5(score.avg)}</span></div>
            <div class="score-box exp"><span class="small" style="color:var(--accent-2)">Especialistas</span><b>${fmt(g.exp)}</b><span class="stars">${stars5(g.exp)}</span></div></div>
          <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">${score.votes.map((n, i) => `
            <div class="row" style="font-size:11px"><span class="dim" style="width:18px">${5 - i}★</span><div class="bar"><i style="width:${Math.round((n / score.total) * 100)}%"></i></div><span class="dim" style="width:18px;text-align:right">${n}</span></div>`).join("")}</div>
          <p class="dim" style="font-size:11px;margin-top:10px">${score.total} avaliações</p></div>
        <div class="card pad"><h3>Amigos que jogaram</h3>
          <div class="row">${["marina", "lucas", "caue"].map((u) => avatar(FRIEND[u], 30)).join("")}<span class="muted small">3 amigos · média 4,7</span></div></div>
      </div>
    </div>`);
}

function publicProfile(user) {
  const f = FRIEND[user] || FRIEND.lucas;
  const content = f.private
    ? `<div class="card private-box">${icon("lock", 26)}<b>Este perfil é privado</b><p class="muted small">Só amigos veem a bio e os comentários de ${f.name}.</p></div>`
    : `<p class="muted small" style="margin-bottom:12px">${f.expert ? `Especialista · ${f.expert}` : "Fã de jogos de ação e indies."}</p>
       ${["hades", "celeste"].map((id) => `<a class="card row" style="padding:10px;margin-bottom:10px" href="#/jogo/${id}">${cover(GAME[id], "width:48px;height:48px")}<div class="grow"><b class="small">${GAME[id].title}</b><p class="muted" style="font-size:11px">“Recomendo demais.”</p></div><span class="stars">★★★★★</span></a>`).join("")}`;
  return shell("amigos", `
    <a class="row muted small" style="margin-top:6px" href="#/amigos">${icon("back", 16)} Voltar para Amigos</a>
    ${f.pending ? '<p class="muted small" style="margin-top:12px">Pedido de amizade recebido. O perfil é privado: a bio e os comentários aparecem depois que vocês forem amigos.</p>' : ""}
    <div class="card profile-card" style="margin-top:16px"><div class="banner" style="background:linear-gradient(120deg,${f.color},#1d1734)"></div>
      <div class="big-avatar" style="background:${f.color}">${f.name[0]}</div>
      <div style="padding:10px 18px 18px" class="row wrap"><div class="grow"><div class="row" style="gap:8px"><h2 style="font-size:22px">${f.name}</h2>${f.expert ? '<span class="tag esp">ESPECIALISTA</span>' : ""}</div><p class="muted small">@${f.user}</p></div>
        <div class="slots">${["16_fundador", "30_primeira_avaliacao"].map((id) => `<div class="badge-tile" style="width:48px;height:48px"><img src="${badgeImg(id)}" style="width:36px;height:36px" alt="" /></div>`).join("")}</div>
        <button class="btn sm ${f.pending ? "primary" : ""}">${f.pending ? "Aceitar pedido" : f.expert ? "Seguir" : "Amigos ✓"}</button></div></div>
    <h3 style="margin:22px 0 12px">Comentários</h3>${content}`);
}

function notFound() {
  return shell("catalogo", `
    <div class="card pad" style="text-align:center;margin-top:40px"><b>Jogo não encontrado</b>
      <p class="muted small" style="margin:6px 0 16px">Ele pode ter saído do catálogo.</p>
      <a class="btn primary" href="#/catalogo">Voltar para o catálogo</a></div>`);
}

// ── Rotas ─────────────────────────────────────────────────
// [padrão, tela, pública?]: as não públicas pedem login
const ROUTES = [
  [/^#?\/?$/, landing, true],
  [/^#\/baixar$/, download, true],
  [/^#\/login$/, () => login(false), true],
  [/^#\/cadastro$/, () => login(true), true],
  [/^#\/catalogo$/, catalog],
  [/^#\/feed$/, feed],
  [/^#\/para-voce$/, forYou],
  [/^#\/lista$/, library],
  [/^#\/amigos$/, friends],
  [/^#\/loja$/, store],
  [/^#\/perfil$/, profile],
  [/^#\/badges(?:\/([\w]+))?(?:\?mudou)?$/, (m) => badges(m[1])],
  [/^#\/jogo\/([\w-]+)$/, (m) => game(m[1])],
  [/^#\/u\/([\w-]+)$/, (m) => publicProfile(m[1])],
];

function render(keepScroll = false) {
  const hash = location.hash || "#/";
  if (hash === "#recursos" || hash === "#badges") return; // âncoras da landing
  for (const [re, view, isPublic] of ROUTES) {
    const m = hash.match(re);
    if (!m) continue;
    const logged = !!currentUser();
    if (!isPublic && !logged) return void (location.hash = "#/login");
    if (logged && /^#\/(login|cadastro)$/.test(hash)) return void (location.hash = "#/catalogo");
    const y = window.scrollY;
    document.getElementById("app").innerHTML = view(m);
    window.scrollTo(0, keepScroll ? y : 0);
    // veio digitando na busca de outra tela: continua digitando no catálogo
    if (hash === "#/catalogo" && catalogState.query) {
      const input = document.querySelector("[data-search]");
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    return;
  }
  location.hash = "#/";
}

// ── Ações (cliques e formulários) ─────────────────────────
const showMessage = (form, selector, text) => {
  form.querySelectorAll(".form-error, .form-ok").forEach((p) => (p.hidden = true));
  const p = form.querySelector(selector);
  p.textContent = text;
  p.hidden = false;
};
const formError = (form, text) => showMessage(form, ".form-error", text);
const signIn = (username) => {
  db.set("session", username);
  location.hash = "#/catalogo";
};

const SUBMIT = {
  register(form, data) {
    const username = data.username.trim();
    const email = data.email.trim().toLowerCase(); // e-mail sem diferença de maiúsculas, como na API
    if (!/^[A-Za-z0-9_.]{3,20}$/.test(username)) return formError(form, "O nome de usuário precisa ter de 3 a 20 letras, números, _ ou ponto.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return formError(form, "Digite um e-mail válido.");
    if (data.password.length < 8) return formError(form, "A senha precisa ter pelo menos 8 caracteres.");
    const list = users();
    // nome de usuário diferencia maiúsculas (decisão do app), e-mail não
    if (username === DEMO_USER.username || list.some((u) => u.username === username)) return formError(form, "Esse nome de usuário já está em uso.");
    if (list.some((u) => u.email === email)) return formError(form, "Já existe uma conta com esse e-mail.");
    list.push({ username, name: username, email, bio: "", password: scramble(data.password), createdAt: new Date().toISOString() });
    saveUsers(list);
    signIn(username);
  },
  login(form, data) {
    const email = data.email.trim().toLowerCase();
    const found = users().find((u) => u.email === email);
    if (!found || found.password !== scramble(data.password)) return formError(form, "E-mail ou senha incorretos.");
    signIn(found.username);
  },
  comment(form, data) {
    const stars = Number(form.querySelector(".star-pick").dataset.stars);
    if (!stars) return formError(form, "Escolha uma nota de 1 a 5 estrelas.");
    const u = currentUser();
    const gameId = form.dataset.game;
    const list = comments();
    const old = list.find((c) => c.game === gameId && c.user === u.username);
    const fields = { stars, title: data.title.trim(), text: data.text.trim(), spoiler: !!data.spoiler, name: u.name || u.username };
    if (old) Object.assign(old, fields, { edited: true, at: new Date().toISOString() });
    else list.push({ id: Date.now().toString(36), game: gameId, user: u.username, at: new Date().toISOString(), ...fields });
    saveComments(list);
    render(true);
  },
  profile(form, data) {
    const u = currentUser();
    const changes = { name: data.name.trim() || u.username, bio: data.bio.trim() };
    if (u.username === DEMO_USER.username) db.set("demo-profile", changes);
    else saveUsers(users().map((x) => (x.username === u.username ? { ...x, ...changes } : x)));
    // o nome novo também aparece nos comentários já feitos
    saveComments(comments().map((c) => (c.user === u.username ? { ...c, name: changes.name } : c)));
    render(true);
    showMessage(document.querySelector('[data-form="profile"]'), ".form-ok", "Alterações salvas.");
  },
  password(form, data) {
    const u = currentUser();
    if (u.username === DEMO_USER.username) return formError(form, "A conta de demonstração não tem senha. Crie uma conta para testar.");
    if (u.password !== scramble(data.current)) return formError(form, "A senha atual está incorreta.");
    if (data.next.length < 8) return formError(form, "A nova senha precisa ter pelo menos 8 caracteres.");
    if (data.next === data.current) return formError(form, "A nova senha precisa ser diferente da atual.");
    saveUsers(users().map((x) => (x.username === u.username ? { ...x, password: scramble(data.next) } : x)));
    form.reset();
    showMessage(form, ".form-ok", "Senha alterada com sucesso.");
  },
};

const ACTIONS = {
  "skip-login": () => signIn(DEMO_USER.username),
  logout,
  genre(el) {
    catalogState.genre = el.dataset.genre;
    catalogState.limit = 24;
    document.querySelectorAll('[data-act="genre"]').forEach((b) => b.classList.toggle("on", b === el));
    document.getElementById("catalog-grid").innerHTML = catalogGrid();
  },
  "more-games"() {
    catalogState.limit += 24;
    document.getElementById("catalog-grid").innerHTML = catalogGrid();
  },
  "pick-star"(el) {
    const n = Number(el.dataset.n);
    const box = el.parentElement;
    box.dataset.stars = n;
    box.querySelectorAll("button").forEach((b) => b.classList.toggle("on", Number(b.dataset.n) <= n));
  },
  "cancel-comment": () => render(true),
  spoiler(el) {
    el.nextElementSibling.hidden = false;
    el.remove();
  },
  "delete-comment"(el) {
    if (!confirm("Excluir o seu comentário? Isso não pode ser desfeito.")) return;
    saveComments(comments().filter((c) => c.id !== el.dataset.id));
    render(true);
  },
  "delete-account"() {
    const u = currentUser();
    if (!confirm("Excluir a sua conta e os seus comentários deste navegador? Isso não pode ser desfeito.")) return;
    saveUsers(users().filter((x) => x.username !== u.username));
    saveComments(comments().filter((c) => c.user !== u.username));
    if (u.username === DEMO_USER.username) db.set("demo-profile", null);
    logout();
  },
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  e.preventDefault();
  ACTIONS[el.dataset.act]?.(el);
});
document.addEventListener("submit", (e) => {
  const form = e.target.closest("[data-form]");
  if (!form) return;
  e.preventDefault();
  SUBMIT[form.dataset.form]?.(form, Object.fromEntries(new FormData(form)));
});
document.addEventListener("input", (e) => {
  if (!e.target.matches("[data-search]")) return;
  catalogState.query = e.target.value;
  catalogState.limit = 24;
  if (location.hash === "#/catalogo") document.getElementById("catalog-grid").innerHTML = catalogGrid();
  else location.hash = "#/catalogo";
});

window.addEventListener("hashchange", () => render());
render();
