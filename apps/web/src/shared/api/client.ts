import { assertApiUrl, env } from "@/shared/config/env";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface FetchOptions extends Omit<RequestInit, "method" | "body"> {
  params?: Record<string, string | number | boolean | undefined>;
}

/**
 * Wrapper sobre fetch para chamadas à API NestJS.
 *
 * - Base URL lida de NEXT_PUBLIC_API_URL
 * - credentials: "include" → envia cookies httpOnly (JWT) automaticamente
 * - Content-Type: application/json por padrão
 * - Lança ApiError com statusCode quando a resposta não for 2xx
 *
 * Tratamento global:
 *   - 401 (qualquer código) → redireciona para /auth/login?reason=expired
 *   - 403                   → redireciona para /unauthorized?from=<path>
 *
 * Loops são evitados via `isOnSafePath()`: se já estivermos em /auth/login,
 * /auth/callback ou /unauthorized, nenhum redirect é disparado — o componente
 * trata o estado localmente.
 */

export const AUTH_ERROR_CODES = {
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
} as const;

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const REDIRECT_SAFE_PATHS = ["/auth/login", "/auth/callback", "/unauthorized"];

function currentPath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname + window.location.search;
}

function isOnSafePath(): boolean {
  if (typeof window === "undefined") return true;
  const path = window.location.pathname;
  return REDIRECT_SAFE_PATHS.some((p) => path.startsWith(p));
}

/** Triggers full-page navigation (not router.push) so caches/state reset. */
function hardRedirect(url: string): void {
  if (typeof window === "undefined") return;
  window.location.assign(url);
}

/**
 * Best-effort logout: clears the httpOnly cookie server-side. Fire-and-forget.
 * Skipped errors — we're already on our way to the login screen.
 */
async function clearSessionCookie(): Promise<void> {
  try {
    await fetch(`${env.apiUrl}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // ignore — token expired anyway, cookie may not be removable here
  }
}

async function handleAuthFailure(status: number, _code: string | undefined): Promise<void> {
  if (typeof window === "undefined") return;
  if (isOnSafePath()) return;

  if (status === 401) {
    // Qualquer 401 numa página protegida significa sessão inválida/ausente.
    // Limpa cookie (best-effort) e manda para login com aviso de expiração.
    await clearSessionCookie();
    hardRedirect("/auth/login?reason=expired");
    return;
  }

  if (status === 403) {
    const from = encodeURIComponent(currentPath());
    hardRedirect(`/unauthorized?from=${from}`);
    return;
  }
}

interface ApiErrorBody {
  message?: string;
  code?: string;
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: FetchOptions = {},
): Promise<T> {
  const { params, ...rest } = options;

  // Monta query string opcional. assertApiUrl falha cedo se a var não está
  // definida em runtime — evita request silencioso pra URL relativa quebrada.
  const baseUrl = assertApiUrl();
  const url = new URL(`${baseUrl}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...rest.headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "include", // envia cookie de sessão JWT
    ...rest,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    let code: string | undefined;
    try {
      const json = (await res.json()) as ApiErrorBody;
      if (json.message) message = json.message;
      if (json.code) code = json.code;
    } catch {
      // resposta não-JSON — mantém mensagem genérica
    }

    // Disparar redirect global ANTES de propagar o erro (não bloqueia await
    // — hardRedirect troca a página, então o caller raramente verá o reject)
    void handleAuthFailure(res.status, code);

    throw new ApiError(res.status, message, code);
  }

  // 204 No Content — sem body
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(path: string, options?: FetchOptions) =>
    request<T>("GET", path, undefined, options),

  post: <T>(path: string, body?: unknown, options?: FetchOptions) =>
    request<T>("POST", path, body, options),

  patch: <T>(path: string, body?: unknown, options?: FetchOptions) =>
    request<T>("PATCH", path, body, options),

  put: <T>(path: string, body?: unknown, options?: FetchOptions) =>
    request<T>("PUT", path, body, options),

  delete: <T>(path: string, options?: FetchOptions) =>
    request<T>("DELETE", path, undefined, options),
};
