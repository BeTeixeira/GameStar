// Validações do cadastro feitas no app antes de chamar a API (mesmos limites da API).

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 50;
export const PASSWORD_MIN = 8;
// A API usa bcrypt, que só aceita até 72 bytes (letra com acento conta 2)
export const PASSWORD_MAX_BYTES = 72;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

// Tamanho em bytes UTF-8 (sem depender de TextEncoder)
export function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

// TEXTO EDITÁVEL — devolve o primeiro problema do formulário de cadastro, ou null
export function registerFormError(username: string, email: string, password: string): string | null {
  const name = username.trim();
  if (name.length < USERNAME_MIN || name.length > USERNAME_MAX)
    return `O nome de usuário precisa ter de ${USERNAME_MIN} a ${USERNAME_MAX} caracteres.`;
  if (!isValidEmail(email)) return "E-mail inválido.";
  if (password.length < PASSWORD_MIN) return `A senha precisa ter pelo menos ${PASSWORD_MIN} caracteres.`;
  if (utf8Length(password) > PASSWORD_MAX_BYTES) return "A senha é longa demais.";
  return null;
}

// TEXTO EDITÁVEL — conflitos do cadastro (a API responde em inglês)
export function registerConflictMessage(message: string): string {
  if (message.startsWith("Email")) return "Esse e-mail já está em uso.";
  if (message.startsWith("Username")) return "Esse nome de usuário já está em uso.";
  return message;
}
