"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCloserWeekly } from "@/features/comercial/hooks/use-weekly-metrics";
import { WeeklyCloserTable } from "@/features/comercial/components/weekly-metrics-table";
import { KpiCard, KpiCardSkeleton } from "@/features/comercial";
import { Skeleton } from "@/shared/ui/skeleton";

// ─── Week helpers ─────────────────────────────────────────────────────────────

function isoMonday(d: Date): string {
  const c = new Date(d);
  c.setDate(c.getDate() - ((c.getDay() + 6) % 7));
  return c.toISOString().slice(0, 10);
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function fmtWeekLabel(start: string, end: string): string {
  const s = new Date(start + "T12:00:00Z");
  const e = new Date(end + "T12:00:00Z");
  const fmt = (d: Date) =>
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });
  return `${fmt(s)} – ${fmt(e)}`;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CloserWeeklyPage() {
  const [weekStart, setWeekStart] = useState(() => isoMonday(new Date()));
  const weekEnd = addDays(weekStart, 6);

  const { data, isLoading, isError } = useCloserWeekly({
    startDate: weekStart,
    endDate: weekEnd,
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Weekly Closers</h1>
          <p className="text-sm text-muted-foreground">RR · Won · Valor por dia da semana.</p>
        </div>

        {/* Week picker */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWeekStart(addDays(weekStart, -7))}
            className="p-1.5 rounded-md border hover:bg-muted/50 transition-colors"
            aria-label="Semana anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-medium min-w-[160px] text-center">
            {fmtWeekLabel(weekStart, weekEnd)}
          </span>
          <button
            onClick={() => setWeekStart(addDays(weekStart, 7))}
            className="p-1.5 rounded-md border hover:bg-muted/50 transition-colors"
            aria-label="Próxima semana"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => <KpiCardSkeleton key={i} />)}
        </div>
      ) : data ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiCard label="RR (semana)" value={data.totals.rr} />
          <KpiCard label="Won (semana)" value={data.totals.won} />
          <KpiCard
            label="Valor (semana)"
            value={`R$ ${parseFloat(data.totals.valorTotal).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`}
          />
        </div>
      ) : null}

      {/* Table */}
      {isLoading ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : data ? (
        <WeeklyCloserTable data={data} />
      ) : null}

      {/* Error */}
      {isError && (
        <p className="text-sm text-destructive">Erro ao carregar dados weekly dos closers.</p>
      )}
    </div>
  );
}
