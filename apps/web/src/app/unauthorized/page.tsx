"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Home, ShieldOff } from "lucide-react";
import { Button } from "@/shared/ui/button";

/**
 * Página /unauthorized — exibida quando a API retorna 403.
 *
 * Distingue do caso de "sessão expirada" (que vai para /auth/login).
 * Aqui o usuário ESTÁ autenticado mas não tem permissão para acessar
 * o recurso. Permite voltar para a tela anterior ou ir ao início.
 */
function UnauthorizedContent() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from");

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/leads");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center space-y-6">
        <div className="mx-auto h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
          <ShieldOff className="h-8 w-8 text-destructive" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Acesso não autorizado</h1>
          <p className="text-sm text-muted-foreground">
            Você não tem permissão para acessar este recurso.
            {from
              ? " Entre em contato com um administrador caso precise de acesso."
              : ""}
          </p>
          {from ? (
            <p className="text-[11px] text-muted-foreground/70 break-all">
              Origem: <code className="font-mono">{decodeURIComponent(from)}</code>
            </p>
          ) : null}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <Button size="sm" className="gap-2" onClick={() => router.push("/leads")}>
            <Home className="h-4 w-4" />
            Início
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function UnauthorizedPage() {
  return (
    <Suspense fallback={null}>
      <UnauthorizedContent />
    </Suspense>
  );
}
