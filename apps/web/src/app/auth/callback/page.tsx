"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/shared/lib/supabase";
import { apiClient, ApiError } from "@/shared/api";
import { useAuthStore, type AuthUser } from "@/features/auth";

/**
 * Página de callback do OAuth Google/Supabase.
 *
 * Fluxo:
 *   1. Supabase redireciona aqui com ?code=... após o login Google
 *   2. supabase.auth.getSession() troca o code por uma sessão (PKCE automático)
 *   3. Enviamos o access_token para POST /api/auth/login
 *   4. API valida, emite JWT httpOnly cookie, retorna User
 *   5. Hidratamos o store e redirecionamos para /leads
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const hasRun = useRef(false); // evita dupla execução no Strict Mode

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const handleCallback = async () => {
      // Supabase troca o ?code da URL por uma sessão automaticamente
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error || !session) {
        router.push("/auth/login");
        return;
      }

      // Envia o token Supabase para a API — API emite JWT próprio em cookie
      const user = await apiClient.post<AuthUser>("/api/auth/login", {
        supabaseAccessToken: session.access_token,
      });

      setUser(user);
      router.push("/leads");
    };

    handleCallback().catch((err) => {
      // 401 = usuário existe no Supabase mas não no sistema (acesso negado)
      if (err instanceof ApiError && err.statusCode === 401) {
        router.push("/auth/login?error=unauthorized");
      } else {
        router.push("/auth/login?error=callback_failed");
      }
    });
  }, [router, setUser]);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="text-center space-y-3">
        <div
          className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"
          aria-label="Carregando"
        />
        <p className="text-sm text-muted-foreground">Autenticando...</p>
      </div>
    </main>
  );
}
