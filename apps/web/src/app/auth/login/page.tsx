"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/shared/lib/supabase";
import { Button } from "@/shared/ui";

function getCallbackUrl() {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/auth/callback`;
}

/**
 * Banner mostrado quando o usuário foi redirecionado para o login com
 * `?reason=expired` — sessão JWT venceu durante o uso.
 */
function ExpiredSessionBanner() {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-amber-700 dark:text-amber-300"
    >
      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
      <div className="text-xs">
        <p className="font-semibold">Sua sessão expirou.</p>
        <p className="text-amber-700/80 dark:text-amber-300/80">
          Faça login novamente para continuar.
        </p>
      </div>
    </div>
  );
}

function LoginContent() {
  const params = useSearchParams();
  const reason = params.get("reason");

  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getCallbackUrl(),
      },
    });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm space-y-6 px-4">
        {/* Logo / título */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Sales Hub</h1>
          <p className="text-muted-foreground text-sm">
            Plataforma comercial interna — Método 12P
          </p>
        </div>

        {reason === "expired" ? <ExpiredSessionBanner /> : null}

        {/* Card de login */}
        <div className="rounded-lg border bg-card p-8 shadow-sm space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Bem-vindo</h2>
            <p className="text-sm text-muted-foreground">
              Entre com sua conta Google corporativa para acessar o painel.
            </p>
          </div>

          <Button
            onClick={handleGoogleLogin}
            className="w-full"
            size="lg"
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Entrar com Google
          </Button>
        </div>
      </div>
    </main>
  );
}

/**
 * Tela de login — único ponto de entrada para usuários não autenticados.
 * Redireciona para Google OAuth via Supabase.
 * Após autenticação, Supabase volta para /auth/callback.
 *
 * `useSearchParams()` requer Suspense boundary no App Router.
 */
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
