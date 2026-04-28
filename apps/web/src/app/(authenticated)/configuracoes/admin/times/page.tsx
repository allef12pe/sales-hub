"use client";

import { Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";
import { useAdminTimes } from "@/features/configuracoes";

export default function AdminTimesPage() {
  const { data, isLoading, isError } = useAdminTimes();

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Times</h2>
        <p className="text-sm text-muted-foreground">
          {data ? `${data.data.length} time(s)` : "Gerenciar times comerciais"}
        </p>
      </div>

      {isError && <p className="text-sm text-destructive">Erro ao carregar times.</p>}

      <div className="space-y-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="bg-card animate-pulse">
                <CardContent className="p-4 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </CardContent>
              </Card>
            ))
          : data?.data.map((time) => (
              <Card key={time.id} className="bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    {time.nome ?? `Time #${time.id}`}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {time.membros.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sem membros</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {time.membros.map((m) => (
                        <Badge key={m.id} variant="outline" className="text-xs">
                          {m.nome ?? m.id}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
      </div>
    </div>
  );
}
