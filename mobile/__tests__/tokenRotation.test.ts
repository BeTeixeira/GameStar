/// <reference types="jest" />
// Trocar a senha: a API recusa o token antigo antes de o app receber o novo. Um 401 de
// outra chamada nesse meio-tempo não pode deslogar quem acabou de trocar a senha.
import { api, setAuthToken, setUnauthorizedHandler, whileRotatingToken } from "../src/services/api";

const unauthorized = () =>
  Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ detail: "Could not validate credentials." }) });

describe("whileRotatingToken", () => {
  const realFetch = globalThis.fetch;
  const onUnauthorized = jest.fn();

  beforeEach(() => {
    onUnauthorized.mockReset();
    setUnauthorizedHandler(onUnauthorized);
    setAuthToken("token-antigo");
    globalThis.fetch = jest.fn(unauthorized) as any;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    setUnauthorizedHandler(null);
    setAuthToken(null);
  });

  it("um 401 durante a troca do token não desloga", async () => {
    await whileRotatingToken(async () => {
      await expect(api.get("/api/v1/notifications")).rejects.toMatchObject({ status: 401 });
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("fora da troca, 401 do token atual continua deslogando", async () => {
    await expect(api.get("/api/v1/users/me")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("libera de novo mesmo se a troca der erro", async () => {
    await expect(whileRotatingToken(() => Promise.reject(new Error("senha errada")))).rejects.toThrow();
    await expect(api.get("/api/v1/users/me")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
