// ============================================================
// BUSCA DE JOGOS — acha o jogo mesmo sem o nome perfeito:
//   - sigla: "gta" → Grand Theft Auto, "tlou 2" → The Last of Us Parte II;
//   - palavras fora de ordem ou começadas: "auto grand", "last us";
//   - sem acento, maiúscula ou símbolo de marca: "heroi" → Herói, "batman" → Batman™;
//   - número romano ou arábico: "mortal kombat 10" → Mortal Kombat X;
//   - erro pequeno de digitação em palavras de 4+ letras: "subnautca", "resident evel";
//   - desenvolvedora, gênero, categoria e estilos também contam, com peso menor.
// Os mais parecidos vêm primeiro; empate mantém a ordem original da lista.
// Testes em __tests__/gameSearch.test.ts.
// ============================================================

export type Searchable = {
  title: string;
  developer: string;
  genre: string;
  category?: string;
  styles?: string[];
};

const ROMAN: Record<string, string> = {
  i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10",
};

// Pontuação de cada forma de achar (maior = mais parecido)
const SCORE = { exact: 120, starts: 110, phrase: 100, acronym: 90, words: 70, fuzzy: 50, other: 30 };

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ") // ™, ®, pontuação
    .trim();
}

const rawTokens = (text: string) => normalize(text).split(" ").filter(Boolean);
const tokens = (text: string) => rawTokens(text).map((t) => ROMAN[t] ?? t);
const isNumber = (t: string) => /^\d+$/.test(t);
const initials = (list: string[]) => list.filter((t) => !isNumber(t)).map((t) => t[0]).join("");

// Distância de edição com troca de letras vizinhas ("evel" → "evil" = 1)
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

// Quantos erros aceitar: nenhum em palavra curta (evita resultado aleatório)
const allowedErrors = (word: string) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);

// 1 = a palavra do título começa com a buscada; 0.6 = parecida (erro de digitação); 0 = não
function wordMatch(query: string, word: string): number {
  if (isNumber(query) || isNumber(word)) return query === word ? 1 : 0;
  if (word.startsWith(query)) return 1;
  const errors = allowedErrors(query);
  if (errors === 0) return 0;
  const close =
    editDistance(query, word) <= errors || editDistance(query, word.slice(0, query.length)) <= errors;
  return close ? 0.6 : 0;
}

// Todas as palavras buscadas aparecem no texto? Devolve a média de parecença (0 = não)
function allWords(queryWords: string[], textWords: string[]): number {
  let total = 0;
  for (const q of queryWords) {
    const best = Math.max(0, ...textWords.map((w) => wordMatch(q, w)));
    if (best === 0) return 0;
    total += best;
  }
  return total / queryWords.length;
}

function titleScore(queryText: string, queryWords: string[], title: string): number {
  const words = tokens(title);
  const joined = words.join(" ");
  if (joined === queryText) return SCORE.exact;
  if (joined.startsWith(queryText)) return SCORE.starts;
  if (` ${joined}`.includes(` ${queryText}`)) return SCORE.phrase;

  // sigla na primeira palavra buscada ("gta", "tlou"); o resto precisa bater com palavras do título
  const [first, ...rest] = queryWords;
  const acronyms = [initials(words), initials(rawTokens(title))];
  const acronymHit =
    first.length >= 2 &&
    !isNumber(first) &&
    acronyms.some((a) => a === first || (first.length >= 3 && a.startsWith(first)));
  if (acronymHit && (rest.length === 0 || allWords(rest, words) > 0)) return SCORE.acronym;

  const words_ = allWords(queryWords, words);
  if (words_ === 1) return SCORE.words;
  if (words_ > 0) return SCORE.fuzzy;
  return 0;
}

function otherScore(queryText: string, queryWords: string[], item: Searchable): number {
  for (const field of [item.developer, item.genre, item.category ?? "", ...(item.styles ?? [])]) {
    const words = tokens(field);
    if (` ${words.join(" ")}`.includes(` ${queryText}`)) return SCORE.other;
    if (queryWords.every((q) => words.some((w) => w.startsWith(q)))) return SCORE.other;
  }
  return 0;
}

export function searchGames<T extends Searchable>(items: T[], query: string): T[] {
  const queryWords = tokens(query);
  if (queryWords.length === 0) return items;
  const queryText = queryWords.join(" ");
  return items
    .map((item, index) => ({
      item,
      index,
      score: Math.max(titleScore(queryText, queryWords, item.title), otherScore(queryText, queryWords, item)),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((r) => r.item);
}
