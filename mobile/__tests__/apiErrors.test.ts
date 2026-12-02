/// <reference types="jest" />
// Regras de erro da API: o que vira mensagem em português e quando a sessão é apagada.
import {
  ApiError,
  NetworkError,
  TimeoutError,
  errorMessage,
  fetchWithTimeout,
  shouldClearSession,
} from "../src/services/apiErrors";

describe("shouldClearSession (abrir o app com sessão salva)", () => {
  it("apaga a sessão só quando a API recusa o token (401)", () => {
    expect(shouldClearSession(new ApiError("Could not validate credentials.", 401))).toBe(true);
  });

  it.each([500, 502, 503, 404])("mantém a sessão no erro %i do servidor", (status) => {
    expect(shouldClearSession(new ApiError("erro", status))).toBe(false);
  });

  it("mantém a sessão sem internet e quando o servidor demora", () => {
    expect(shouldClearSession(new NetworkError("sem rede"))).toBe(false);
    expect(shouldClearSession(new TimeoutError())).toBe(false);
    expect(shouldClearSession(new Error("qualquer outro"))).toBe(false);
  });
});

describe("errorMessage (detail da API → texto para a tela)", () => {
  it("passa adiante a mensagem simples da API", () => {
    expect(errorMessage({ detail: "Email is already registered." }, 409)).toBe("Email is already registered.");
  });

  const validation = (field: string, msg: string) => ({ detail: [{ loc: ["body", field], msg }] });

  it.each([
    ["password", "String should have at least 8 characters", "A senha precisa ter pelo menos 8 caracteres."],
    ["password", "Value error, Password must be at most 72 bytes.", "A senha é longa demais."],
    ["new_password", "String should have at least 8 characters", "A senha precisa ter pelo menos 8 caracteres."],
    ["username", "String should have at least 3 characters", "O nome de usuário precisa ter de 3 a 50 caracteres."],
    ["email", "value is not a valid email address: An email address must have an @-sign.", "E-mail inválido."],
    ["bio", "String should have at most 160 characters", "A bio pode ter no máximo 160 caracteres."],
  ])("traduz a validação de %s", (field, msg, expected) => {
    expect(errorMessage(validation(field, msg), 422)).toBe(expected);
  });

  it("validação de um campo sem tradução própria vira uma mensagem genérica em português", () => {
    expect(errorMessage(validation("rating", "Input should be less than or equal to 10"), 422)).toBe(
      "Confira os dados preenchidos e tente de novo."
    );
  });

  it("sem corpo de erro mostra o código", () => {
    expect(errorMessage(null, 500)).toBe("Erro HTTP 500");
  });
});

describe("fetchWithTimeout", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
    jest.useRealTimers();
  });

  it("desiste depois do tempo limite com TimeoutError", async () => {
    jest.useFakeTimers();
    // fetch que só termina se for cancelado
    globalThis.fetch = jest.fn(
      (_url: any, init: any) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
        })
    ) as any;

    const pending = fetchWithTimeout("http://api/test", {}, 1000);
    jest.advanceTimersByTime(1000);
    await expect(pending).rejects.toBeInstanceOf(TimeoutError);
  });

  it("devolve a resposta quando ela chega a tempo", async () => {
    const response = { ok: true, status: 200 } as Response;
    globalThis.fetch = jest.fn(() => Promise.resolve(response)) as any;
    await expect(fetchWithTimeout("http://api/test", {}, 1000)).resolves.toBe(response);
  });

  it("falha de rede continua sendo NetworkError", async () => {
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError("Network request failed"))) as any;
    await expect(fetchWithTimeout("http://api/test", {}, 1000)).rejects.toBeInstanceOf(NetworkError);
  });
});

describe("TimeoutError", () => {
  it("é um tipo de NetworkError (o app trata como 'sem conexão') com aviso de servidor acordando", () => {
    const error = new TimeoutError();
    expect(error).toBeInstanceOf(NetworkError);
    expect(error.message).toContain("acordando");
  });
});
