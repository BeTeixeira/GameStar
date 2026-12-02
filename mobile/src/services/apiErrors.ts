// ============================================================
// ERROS DA API — tipos de erro, mensagens em português e tempo limite das chamadas.
// Sem imports nativos (expo-*): é testado em __tests__/apiErrors.test.ts.
// ============================================================

// Falha de rede (sem internet, servidor fora do ar): a requisição nem chegou na API.
export class NetworkError extends Error {}

// TEXTO EDITÁVEL — o Render (plano grátis) dorme e leva perto de 1 minuto para acordar
export const TIMEOUT_MESSAGE = "O servidor está acordando. Tente de novo em instantes.";

// A API não respondeu a tempo. É um tipo de NetworkError: a tela trata como "sem conexão".
export class TimeoutError extends NetworkError {
  constructor() {
    super(TIMEOUT_MESSAGE);
  }
}

// Erro HTTP da API; `status` permite tratar casos específicos (ex: 404, 409) na tela.
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

// Ao abrir o app com sessão salva: só apaga a sessão quando a API recusa o token (401).
// Erro do servidor (500, 502, 503 no deploy ou com o Render acordando), sem internet ou
// demora mantêm a sessão: o app mostra "sem conexão" com o botão de tentar de novo.
export function shouldClearSession(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

// TEXTO EDITÁVEL — validação da API (422) por campo; a mensagem do Pydantic vem em inglês
const GENERIC_VALIDATION = "Confira os dados preenchidos e tente de novo.";

function validationMessage(field: string, msg: string): string {
  const text = msg.toLowerCase();
  if (field === "password" || field === "new_password") {
    if (text.includes("72")) return "A senha é longa demais.";
    return "A senha precisa ter pelo menos 8 caracteres.";
  }
  if (field === "username") return "O nome de usuário precisa ter de 3 a 50 caracteres.";
  if (field === "email") return "E-mail inválido.";
  if (field === "bio") return "A bio pode ter no máximo 160 caracteres.";
  if (field === "display_name") return "O nome pode ter no máximo 60 caracteres.";
  return GENERIC_VALIDATION;
}

// FastAPI devolve erros como { detail: "..." } ou, em validação (422), { detail: [{ loc, msg }] }
export function errorMessage(err: any, status: number): string {
  const detail = err?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    const loc: unknown[] = Array.isArray(first?.loc) ? first.loc : [];
    const field = String(loc[loc.length - 1] ?? "");
    return validationMessage(field, String(first?.msg ?? ""));
  }
  return `Erro HTTP ${status}`;
}

// fetch com tempo limite: cancela a chamada e lança TimeoutError se a API não responder.
// Falha de rede vira NetworkError, como antes.
export async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (timedOut) throw new TimeoutError();
    throw new NetworkError(e instanceof Error ? e.message : "Network request failed");
  } finally {
    clearTimeout(timer);
  }
}
