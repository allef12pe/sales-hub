"use client";

import Link from "next/link";
import { User } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { useUsuarios } from "@/features/comercial";

export default function PreVendasIndividualPage() {
  const { data, isLoading, isError } = useUsuarios("SDR");

  if (isError) {
    return (
      <p className="text-sm text-destructive py-8">
        Erro ao carregar lista de SDRs.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Selecione um SDR para ver métricas individuais.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="bg-card animate-pulse">
                <CardContent className="p-4 flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </CardContent>
              </Card>
            ))
          : data?.data.map((sdr) => (
              <Link key={sdr.id} href={`/comercial/prevendas/individual/${sdr.id}`}>
                <Card className="bg-card hover:bg-card/80 transition-colors cursor-pointer group">
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate group-hover:text-primary transition-colors">
                        {sdr.nome ?? "Sem nome"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {sdr.email ?? "—"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
      </div>

      {!isLoading && data?.data.length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">
          Nenhum SDR encontrado.
        </p>
      )}
    </div>
  );
}
