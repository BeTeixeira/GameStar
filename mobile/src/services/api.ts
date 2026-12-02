import Constants from "expo-constants";
import { Platform } from "react-native";
import { File, UploadType } from "expo-file-system";
import { ApiError, NetworkError, TimeoutError, errorMessage, fetchWithTimeout } from "./apiErrors";

// Tipos de erro ficam em apiErrors.ts (testados); reexportados para as telas
export { ApiError, NetworkError, TimeoutError } from "./apiErrors";

// ============================================================
// CLIENTE DA API (backend FastAPI em backend/).
//
// Endereço da API, em ordem de prioridade:
//   1) variável EXPO_PUBLIC_API_URL (ex: EXPO_PUBLIC_API_URL=http://192.168.0.10:8000)
//   2) APK / EAS Update (modo produção): "extra.apiUrl" do app.json (API no Render).
//      Fica no app.json, e não no eas.json, porque o EAS Update não lê as
//      variáveis de ambiente do build — o mesmo endereço vale para os dois.
//   3) no celular (Expo Go / dev build): mesmo IP do servidor do Expo, porta 8000
//   4) no navegador: http://localhost:8000
//   5) emulador Android sem Expo Go: http://10.0.2.2:8000
// ============================================================

const API_PORT = 8000;

function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  const fromConfig = Constants.expoConfig?.extra?.apiUrl as string | undefined;
  if (!__DEV__ && fromConfig) return fromConfig.replace(/\/$/, "");

  if (Platform.OS === "web") return `http://localhost:${API_PORT}`;

  // hostUri é o endereço do servidor de desenvolvimento, ex: "192.168.0.10:8081".
  // Extraímos só o IP e trocamos a porta pela da API.
  // (expoGoConfig.hostUri saiu dos tipos do expo-manifests, mas versões do Expo Go ainda o enviam)
  const hostUri =
    Constants.expoConfig?.hostUri ?? (Constants.expoGoConfig as { hostUri?: string } | null)?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(":")[0];
    return `http://${ip}:${API_PORT}`;
  }
  return `http://10.0.2.2:${API_PORT}`;
}

export const BASE_URL = resolveBaseUrl();

let _token: string | null = null;

export function setAuthToken(token: string | null): void {
  _token = token;
}

// Chamado quando a API recusa o token (401): sessão vencida ou conta removida.
// O AuthContext registra aqui o logout com o aviso "sua sessão expirou".
let _onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  _onUnauthorized = handler;
}

// Enquanto a senha é trocada, a API passa a recusar o token antigo antes de o app
// receber o novo: um 401 de outra chamada nesse meio-tempo não pode deslogar.
let _rotatingToken = false;
export async function whileRotatingToken<T>(task: () => Promise<T>): Promise<T> {
  _rotatingToken = true;
  try {
    return await task();
  } finally {
    _rotatingToken = false;
  }
}

function handleUnauthorized(status: number, sentToken: string | null): void {
  if (_rotatingToken) return;
  // Só desloga se o 401 veio do token atual (evita deslogar por uma resposta atrasada de outra sessão)
  if (status === 401 && sentToken && sentToken === _token) _onUnauthorized?.();
}

function networkError(): NetworkError {
  // TEXTO EDITÁVEL
  const base = "Sem conexão com o servidor. Confira sua internet e tente de novo.";
  return new NetworkError(__DEV__ ? `${base} (API: ${BASE_URL})` : base);
}

// Tempo limite das chamadas. A primeira espera mais: o Render (plano grátis) dorme e
// leva perto de 1 minuto para acordar. Depois que a API respondeu, 20 s bastam.
const FIRST_CALL_TIMEOUT_MS = 60_000;
const CALL_TIMEOUT_MS = 20_000;
let _apiAwake = false;

async function send(path: string, init: RequestInit, label: string): Promise<Response> {
  try {
    const res = await fetchWithTimeout(
      `${BASE_URL}${path}`,
      init,
      _apiAwake ? CALL_TIMEOUT_MS : FIRST_CALL_TIMEOUT_MS
    );
    _apiAwake = true;
    return res;
  } catch (e) {
    console.warn(`[api] ${label} falhou antes de chegar na API:`, e);
    if (e instanceof TimeoutError) {
      _apiAwake = false; // a API pode ter dormido de novo: a próxima espera mais
      throw e;
    }
    throw networkError();
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  // FormData (upload de arquivo) vai como multipart: o fetch define o Content-Type com o boundary
  const isForm = body instanceof FormData;
  const headers: Record<string, string> = {
    // ngrok grátis mostra uma página de aviso para navegadores; este cabeçalho pula o aviso
    "ngrok-skip-browser-warning": "1",
  };
  if (!isForm) headers["Content-Type"] = "application/json";
  const sentToken = _token;
  if (sentToken) headers["Authorization"] = `Bearer ${sentToken}`;

  const res = await send(
    path,
    {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    },
    `${method} ${path}`
  );

  if (!res.ok) {
    handleUnauthorized(res.status, sentToken);
    const err = await res.json().catch(() => null);
    throw new ApiError(errorMessage(err, res.status), res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function loginWithPassword(email: string, password: string): Promise<string> {
  const body = new URLSearchParams({ username: email, password });
  const res = await send(
    "/api/v1/auth/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "ngrok-skip-browser-warning": "1",
      },
      body: body.toString(),
    },
    "login"
  );
  if (!res.ok) {
    if (res.status === 401) throw new Error("Email ou senha incorretos.");
    const err = await res.json().catch(() => null);
    throw new ApiError(errorMessage(err, res.status), res.status);
  }
  const data = await res.json();
  return data.access_token as string;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  // body opcional: ex. DELETE /users/me manda a senha para confirmar
  delete: (path: string, body?: unknown) => request<void>("DELETE", path, body),
};

// Arquivo escolhido no aparelho (ex: resultado do expo-image-picker)
export type LocalFile = { uri: string; name: string; type: string };

// Envia um arquivo como multipart, no campo "file" (o que a API espera).
//
// Não usa fetch + FormData: o Expo troca o fetch global pelo expo/fetch, que NÃO
// aceita o formato { uri, name, type } do React Native (lança erro antes de enviar).
// No celular, quem envia é o expo-file-system (upload nativo do arquivo); no
// navegador, o arquivo é lido e vai por FormData normal.
export async function uploadFile<T>(method: "PUT" | "POST", path: string, file: LocalFile): Promise<T> {
  const headers: Record<string, string> = { "ngrok-skip-browser-warning": "1" };
  const sentToken = _token;
  if (sentToken) headers["Authorization"] = `Bearer ${sentToken}`;

  if (Platform.OS === "web") {
    const form = new FormData();
    form.append("file", await (await fetch(file.uri)).blob(), file.name);
    return request<T>(method, path, form);
  }

  let result: { status: number; body: string };
  try {
    result = await new File(file.uri).upload(`${BASE_URL}${path}`, {
      httpMethod: method,
      uploadType: UploadType.MULTIPART,
      fieldName: "file",
      mimeType: file.type,
      headers,
    });
  } catch (e) {
    console.warn(`[api] upload ${path} falhou antes de chegar na API:`, e);
    throw networkError();
  }

  handleUnauthorized(result.status, sentToken);
  let data: any = null;
  try {
    data = result.body ? JSON.parse(result.body) : null;
  } catch {
    data = null;
  }
  if (result.status >= 400) throw new ApiError(errorMessage(data, result.status), result.status);
  return data as T;
}

// Imagens enviadas ficam na API com caminho relativo (ex: "/uploads/avatars/x.gif")
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : `${BASE_URL}${path}`;
}
