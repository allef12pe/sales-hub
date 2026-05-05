"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { apiClient, ApiError } from "@/shared/api";
import { useAuthStore, type AuthUser } from "./store";

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * AuthProvider — verifica a sessão JWT na montagem + agenda auto-logout.
 *
 * Fluxo:
 *   1. GET /api/auth/me → hidrata store (200) ou clearUser (401)
 *   2. Se user.tokenExp existir, agenda setTimeout para disparar logout
 *      automaticamente quando o token expirar.
 *   3. Cleanup: clearTimeout no unmount.
 *
 * O auto-logout chama POST /logout (limpa cookie) e redireciona
 * para /auth/login?reason=expired (banner amigável).
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const { setUser, clearUser } = useAuthStore();
  const tokenExp = useAuthStore((s) => s.user?.tokenExp);

  // 1. Hidrata sessão
  useEffect(() => {
    apiClient
      .get<AuthUser>("/api/auth/me")
      .then((user) => setUser(user))
      .catch((err) => {
        if (err instanceof ApiError && err.statusCode === 401) clearUser();
        else clearUser();
      });
  }, [setUser, clearUser]);

  // 2. Agenda auto-logout no momento exato de expiração do JWT
  useEffect(() => {
    if (!tokenExp) return;

    const expMs = tokenExp * 1000;
    const nowMs = Date.now();
    const delay = expMs - nowMs;

    // Token já expirou → faz logout imediatamente
    if (delay <= 0) {
      void doExpiredLogout();
      return;
    }

    // setTimeout tem limite ~24.8 dias (2^31-1 ms). Tokens mais longos: ignora
    // (refazemos o /me na próxima montagem do app).
    if (delay > 2_147_483_647) return;

    const timer = setTimeout(() => {
      void doExpiredLogout();
    }, delay);

    return () => clearTimeout(timer);
  }, [tokenExp]);

  return <>{children}</>;
}

/**
 * Logout disparado por expiração de token. Chama /logout no backend
 * (best-effort), limpa o estado local e redireciona com reason=expired
 * para mostrar o banner "Sessão expirada" na tela de login.
 */
async function doExpiredLogout() {
  try {
    await apiClient.post("/api/auth/logout");
  } catch {
    // Cookie já pode estar inválido — segue para limpar UI
  }
  useAuthStore.getState().clearUser();
  // Hard redirect para garantir que qualquer estado em memória seja descartado
  if (typeof window !== "undefined") {
    window.location.href = "/auth/login?reason=expired";
  }
}
