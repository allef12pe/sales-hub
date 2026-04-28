"use client";

import { useState } from "react";
import { useAtendimentoMetrics, useLeadsMetrics, KpiCard, KpiCardSkeleton } from "@/features/comercial";
import {
  ConversionFunnel,
  PipelineBarChart,
  ConversionTable,
} from "@/features/comercial/components/funil-chart";
import { Skeleton } from "@/shared/ui/skeleton";

// ─── Date filter ──────────────────────────────────────────────────────────────

function DateRangeFilter({
  startDate,
  endDate,
  onChange,
}: {
  startDate: string;
  endDate: string;
  onChange: (s: string, e: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <span className="text-xs text-muted-foreground">Período:</span>
      <div className="flex items-center gap-1">
        <span className="text-xs text-muted-foreground">De</span>
        <input
          type="date"
          value={startDate}
          onChange={(ev) => onChange(ev.target.value, endDate)}
          className="h-8 text-sm px-2 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div className="flex items-center gap-1">
        <span className="text-xs text-muted-foreground">Até</span>
        <input
          type="date"
          value={endDate}
          onChange={(ev) => onChange(startDate, ev.target.value)}
          className="h-8 text-sm px-2 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      {(startDate || endDate) && (
        <button
          onClick={() => onChange("", "")}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          Limpar
        </button>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ComercialFunilPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const params = {
    startDate: startDate ? new Date(startDate).toISOString() : undefined,
    endDate: endDate ? new Date(endDate + "T23:59:59").toISOString() : undefined,
  };

  const atendimento = useAtendimentoMetrics(params);
  const leads = useLeadsMetrics(params);

  const isLoading = atendimento.isLoading || leads.isLoading;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Funil Comercial</h1>
          <p className="text-sm text-muted-foreground">
            Conversão Leads → RA → RR → Won e distribuição do pipeline.
          </p>
        </div>
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onChange={(s, e) => { setStartDate(s); setEndDate(e); }}
        />
      </div>

      {/* KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)}
        </div>
      ) : atendimento.data ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Leads (período)" value={atendimento.data.leadsTotal} />
          <KpiCard label="RA (agendadas)" value={atendimento.data.raTotal} />
          <KpiCard label="RR (realizadas)" value={atendimento.data.rrTotal} />
          <KpiCard label="Won (fechadas)" value={atendimento.data.wonTotal} />
        </div>
      ) : null}

      {/* Charts */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-72 rounded-lg" />
          <Skeleton className="h-72 rounded-lg" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {atendimento.data && <ConversionFunnel data={atendimento.data} />}
          {leads.data && <PipelineBarChart data={leads.data.porEtapa} />}
        </div>
      )}

      {/* Conversion table */}
      {!isLoading && atendimento.data && (
        <ConversionTable data={atendimento.data} />
      )}

      {/* Errors */}
      {(atendimento.isError || leads.isError) && (
        <p className="text-sm text-destructive">Erro ao carregar dados do funil.</p>
      )}
    </div>
  );
}
