"use client";

import Link from "next/link";
import { DollarSign, User, Hash, Calendar } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { formatDate } from "@/shared/lib/date";
import type { VendaSummary } from "@sales-hub/contracts";

// ─── Helpers ──────────────────────────────────────────────────────────────

function formatValor(valor: string | null): string {
  if (!valor) return "—";
  const num = parseFloat(valor);
  if (isNaN(num)) return valor;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

// ─── Card ─────────────────────────────────────────────────────────────────

interface Props {
  venda: VendaSummary;
}

export function VendaCard({ venda }: Props) {
  return (
    <Link href={`/vendas/${venda.id}`} className="block group">
      <Card className="bg-card hover:bg-card/80 transition-colors h-full">
        <CardContent className="p-4 space-y-3">

          {/* Cabeçalho: nome + lead number */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold truncate group-hover:text-primary transition-colors">
                {venda.leadNome ?? "Lead sem nome"}
              </p>
              {venda.leadEmpresa && (
                <p className="text-xs text-muted-foreground truncate">
                  {venda.leadEmpresa}
                </p>
              )}
            </div>
            {venda.leadNumber && (
              <span className="flex items-center gap-0.5 text-xs text-muted-foreground font-mono shrink-0">
                <Hash className="h-3 w-3" />
                {venda.leadNumber}
              </span>
            )}
          </div>

          {/* Valor */}
          <div className="flex items-center gap-1.5">
            <DollarSign className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="text-base font-bold text-emerald-400">
              {formatValor(venda.valor)}
            </span>
          </div>

          {/* Produto */}
          {venda.produto && (
            <p className="text-xs text-muted-foreground truncate">
              {venda.produto}
            </p>
          )}

          <div className="border-t border-border pt-3 space-y-1.5">
            {/* Data */}
            {venda.dataWon && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>{formatDate(venda.dataWon)}</span>
              </div>
            )}

            {/* Responsáveis */}
            {(venda.closerNome || venda.sdrNome) && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {[venda.closerNome, venda.sdrNome].filter(Boolean).join(" · ")}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────

export function VendaCardSkeleton() {
  return (
    <Card className="bg-card animate-pulse">
      <CardContent className="p-4 space-y-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="h-3 w-1/3" />
        <div className="border-t border-border pt-3 space-y-1.5">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      </CardContent>
    </Card>
  );
}
