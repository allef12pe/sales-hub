"use client";

import { useRouter } from "next/navigation";
import { apiClient } from "@/shared/api";
import { useAuthStore } from "../store";

/**
 * Hook de logout — chama POST /api/auth/logout (limpa o cookie httpOnly)
 * e redireciona para a tela de login.
 */
export function useLogout() {
  const router = useRouter();
  const clearUser = useAuthStore((s) => s.clearUser);

  const logout = async () => {
    try {
      await apiClient.post("/api/auth/logout");
    } catch {
      // ignora erros de rede — limpa o estado local de qualquer forma
    }
    clearUser();
    router.push("/auth/login");
  };

  return { logout };
}
