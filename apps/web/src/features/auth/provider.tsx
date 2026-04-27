"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { apiClient, ApiError } from "@/shared/api";
import { useAuthStore, type AuthUser } from "./store";

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * AuthProvider — verifica a sessão JWT na montagem do app.
 *
 * Chama GET /api/auth/me com o cookie httpOnly:
 *   - 200 → hidrata o store com o usuário
 *   - 401 → limpa o store (usuário não autenticado)
 *
 * Não bloqueia o render — isLoading começa true e vai para false
 * após a verificação, permitindo que o middleware e os componentes
 * mostrem um loading state.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const { setUser, clearUser } = useAuthStore();

  useEffect(() => {
    apiClient
      .get<AuthUser>("/api/auth/me")
      .then((user) => setUser(user))
      .catch((err) => {
        // 401 é esperado quando não há sessão — não é um erro real
        if (err instanceof ApiError && err.statusCode === 401) {
          clearUser();
        } else {
          // Erros de rede: mantém isLoading=false mas user=null
          clearUser();
        }
      });
  }, [setUser, clearUser]);

  return <>{children}</>;
}
