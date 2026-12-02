/// <reference types="jest" />
// Validações do cadastro feitas no app (mesmos limites da API).
import { isValidEmail, registerConflictMessage, registerFormError, utf8Length } from "../src/utils/validation";

describe("utf8Length", () => {
  it("conta acento como 2 bytes e emoji como 4", () => {
    expect(utf8Length("abc")).toBe(3);
    expect(utf8Length("é")).toBe(2);
    expect(utf8Length("🎮")).toBe(4);
  });
});

describe("isValidEmail", () => {
  it.each(["ana@gmail.com", "  ana@gmail.com  ", "a.b@c.com.br"])("aceita %s", (email) => {
    expect(isValidEmail(email)).toBe(true);
  });
  it.each(["ana", "ana@", "ana@gmail", "a na@gmail.com"])("recusa %s", (email) => {
    expect(isValidEmail(email)).toBe(false);
  });
});

describe("registerFormError", () => {
  const ok = { username: "ana", email: "ana@gmail.com", password: "Senha12345" };

  it("formulário certo não tem erro", () => {
    expect(registerFormError(ok.username, ok.email, ok.password)).toBeNull();
  });

  it("nome de usuário curto ou longo demais", () => {
    expect(registerFormError("ab", ok.email, ok.password)).toContain("3 a 50");
    expect(registerFormError("a".repeat(51), ok.email, ok.password)).toContain("3 a 50");
  });

  it("e-mail sem @", () => {
    expect(registerFormError(ok.username, "ana.gmail.com", ok.password)).toBe("E-mail inválido.");
  });

  it("senha curta ou com mais de 72 bytes", () => {
    expect(registerFormError(ok.username, ok.email, "1234567")).toContain("pelo menos 8");
    expect(registerFormError(ok.username, ok.email, "é".repeat(37))).toBe("A senha é longa demais.");
    expect(registerFormError(ok.username, ok.email, "a".repeat(72))).toBeNull();
  });
});

describe("registerConflictMessage", () => {
  it("traduz e-mail e usuário já usados", () => {
    expect(registerConflictMessage("Email 'ana@gmail.com' is already registered.")).toBe("Esse e-mail já está em uso.");
    expect(registerConflictMessage("Username is already taken.")).toBe("Esse nome de usuário já está em uso.");
    expect(registerConflictMessage("Muitas tentativas. Tente de novo em 5 min.")).toBe(
      "Muitas tentativas. Tente de novo em 5 min."
    );
  });
});
