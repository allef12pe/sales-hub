"use client";

import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { useAdminFuncoes } from "@/features/configuracoes";

export default function AdminFuncoesPage() {
  const { data, isLoading, isError } = useAdminFuncoes();

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Funções</h2>
        <p className="text-sm text-muted-foreground">Cargos e funções dos usuários</p>
      </div>

      {isError && <p className="text-sm text-destructive">Erro ao carregar funções.</p>}

      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Lista de Funções
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-6 py-3 animate-pulse">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-12" />
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data?.data.map((f) => (
                <div key={f.id} className="flex items-center justify-between px-6 py-3">
                  <p className="text-sm font-medium">{f.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {f.totalUsuarios} usuário{f.totalUsuarios !== 1 ? "s" : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
