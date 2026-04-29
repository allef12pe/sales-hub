"use client";

import { Gem, Star } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";

// ── Helpers ────────────────────────────────────────────────────────────────

function formatBRL(value: number, opts?: { decimals?: number }): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: opts?.decimals ?? 0,
    maximumFractionDigits: opts?.decimals ?? 0,
  });
}

function formatBRLCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `R$ ${Math.round(value / 1_000)}k`;
  }
  return `R$ ${value.toFixed(0)}`;
}

function ProgressBar({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
      <div
        className="h-full bg-primary rounded-full transition-all"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

// ── ROAS Card ──────────────────────────────────────────────────────────────

interface RoasProps {
  faturamentoTotal: number;
  totalSpend: number;
  isLoading?: boolean;
}

export function RoasCard({ faturamentoTotal, totalSpend, isLoading }: RoasProps) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardContent className="pt-5">
          <Skeleton className="h-3 w-32 mb-3" />
          <Skeleton className="h-8 w-20 mb-3" />
          <div className="flex gap-4">
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-20" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const roas = totalSpend > 0 ? faturamentoTotal / totalSpend : 0;

  return (
    <Card className="bg-card">
      <CardContent className="pt-5">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Return on Ad Spend
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">ROAS</p>
        <p className="text-4xl font-bold mt-2 tabular-nums">
          {roas.toFixed(2)}<span className="text-2xl">x</span>
        </p>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Faturamento</p>
            <p className="text-sm font-semibold mt-0.5">{formatBRLCompact(faturamentoTotal)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Inv. Total</p>
            <p className="text-sm font-semibold mt-0.5">{formatBRLCompact(totalSpend)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Faturamento Card (total) ──────────────────────────────────────────────

interface FatProps {
  faturamento: number;
  metaGlobal: number;
  isLoading?: boolean;
}

export function FaturamentoCard({ faturamento, metaGlobal, isLoading }: FatProps) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardContent className="pt-5">
          <Skeleton className="h-3 w-32 mb-3" />
          <Skeleton className="h-8 w-32 mb-3" />
          <Skeleton className="h-1.5 w-full mb-2" />
          <Skeleton className="h-3 w-40" />
        </CardContent>
      </Card>
    );
  }

  const pct = metaGlobal > 0 ? (faturamento / metaGlobal) * 100 : 0;

  return (
    <Card className="bg-card">
      <CardContent className="pt-5">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Faturamento Total
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">R$</p>
        <p className="text-3xl font-bold mt-2 tabular-nums">{formatBRL(faturamento)}</p>
        <div className="mt-4">
          <ProgressBar pct={pct} />
          <p className="text-[10px] text-muted-foreground mt-1">
            {pct.toFixed(0)}% da meta mensal ({formatBRL(metaGlobal)})
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Faturamento Líquido Card ──────────────────────────────────────────────

interface FatLiqProps {
  faturamentoLiquido: number;
  faturamentoTotal: number;
  metaGlobal: number;
  isLoading?: boolean;
}

export function FaturamentoLiquidoCard({
  faturamentoLiquido,
  faturamentoTotal,
  metaGlobal,
  isLoading,
}: FatLiqProps) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardContent className="pt-5">
          <Skeleton className="h-3 w-32 mb-3" />
          <Skeleton className="h-8 w-32 mb-3" />
          <Skeleton className="h-3 w-40 mb-3" />
          <Skeleton className="h-1.5 w-full" />
        </CardContent>
      </Card>
    );
  }

  const estorno = faturamentoTotal - faturamentoLiquido;
  const pct = metaGlobal > 0 ? (faturamentoLiquido / metaGlobal) * 100 : 0;

  return (
    <Card className="bg-card">
      <CardContent className="pt-5">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Faturamento Atual
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">R$</p>
        <p className="text-3xl font-bold mt-2 tabular-nums">{formatBRL(faturamentoLiquido)}</p>
        {estorno > 0 && (
          <p className="text-xs text-destructive mt-2">
            −{formatBRL(estorno)} em estornos
          </p>
        )}
        <div className="mt-4">
          <ProgressBar pct={pct} />
          <p className="text-[10px] text-muted-foreground mt-1">
            {pct.toFixed(0)}% da meta ({formatBRL(metaGlobal)})
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Ticket Médio Card ──────────────────────────────────────────────────────

interface TicketProps {
  faturamentoBlack: number;
  wonCountBlack: number;
  faturamentoXp: number;
  wonCountXp: number;
  faturamentoTotal: number;
  wonCountTotal: number;
  isLoading?: boolean;
}

export function TicketMedioCard({
  faturamentoBlack,
  wonCountBlack,
  faturamentoXp,
  wonCountXp,
  faturamentoTotal,
  wonCountTotal,
  isLoading,
}: TicketProps) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardContent className="pt-5">
          <Skeleton className="h-3 w-24 mb-1" />
          <Skeleton className="h-3 w-20 mb-3" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-full" />
        </CardContent>
      </Card>
    );
  }

  const ticketBlack = wonCountBlack > 0 ? faturamentoBlack / wonCountBlack : 0;
  const ticketXp = wonCountXp > 0 ? faturamentoXp / wonCountXp : 0;
  const ticketGeral = wonCountTotal > 0 ? faturamentoTotal / wonCountTotal : 0;

  return (
    <Card className="bg-card">
      <CardContent className="pt-5">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Ticket Médio
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">Por Categoria</p>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gem className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">BLACK</span>
            </div>
            <span className="text-sm font-bold text-primary tabular-nums">
              {formatBRL(ticketBlack, { decimals: 2 })}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">XP</span>
            </div>
            <span className="text-sm font-bold text-primary tabular-nums">
              {formatBRL(ticketXp, { decimals: 2 })}
            </span>
          </div>

          <div className="border-t border-border pt-2 flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Geral</span>
            <span className="text-sm font-bold text-primary tabular-nums">
              {formatBRL(ticketGeral, { decimals: 2 })}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
