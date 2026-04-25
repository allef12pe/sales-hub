import { env } from "@/shared/config/env";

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
 */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: FetchOptions = {},
): Promise<T> {
  const { params, ...rest } = options;

  // Monta query string opcional
  const url = new URL(`${env.apiUrl}${path}`);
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
    try {
      const json = (await res.json()) as { message?: string };
      if (json.message) message = json.message;
    } catch {
      // resposta não-JSON — mantém mensagem genérica
    }
    throw new ApiError(res.status, message);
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
