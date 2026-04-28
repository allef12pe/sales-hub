"use client";

import { useState } from "react";
import {
  usePreVendasMetrics,
  KpiCard,
  KpiCardSkeleton,
  ReunioesAreaChart,
  SdrTable,
} from "@/features/comercial";

// ─── Date helpers ─────────────────────────────────────────────────────────

function toISO(d: Date): string {
  return d.toISOString().split("T")[0] + "T00:00:00.000Z";
}

function defaultRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return { startDate: toISO(start), endDate: toISO(end) };
}

// ─── Page ─────────────────────────────────────────────────────────────────

export default function PreVendasGerencialPage() {
  const [range] = useState(defaultRange);

  const { data, isLoading, isError } = usePreVendasMetrics(range);

  if (isError) {
    return (
      <p className="text-sm text-destructive py-8">
        Erro ao carregar métricas. Verifique sua conexão.
      </p>
    );
  }

  return (
    <div className="space-y-6">

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : data ? (
          <>
            <KpiCard label="Reuniões Agendadas (RA)" value={data.totalRA} />
            <KpiCard label="Reuniões Realizadas (RR)" value={data.totalRR} color="green" />
            <KpiCard label="No-Show" value={data.totalNoShow} color="amber" />
            <KpiCard
              label="Taxa RR"
              value={`${data.taxaRR}%`}
              sub="RR / RA"
              color={data.taxaRR >= 50 ? "green" : "amber"}
            />
            <KpiCard
              label="Taxa No-Show"
              value={`${data.taxaNoShow}%`}
              sub="NS / (RR + NS)"
              color={data.taxaNoShow < 20 ? "green" : data.taxaNoShow < 35 ? "amber" : "red"}
            />
          </>
        ) : null}
      </div>

      {/* Gráfico de série temporal */}
      {data && data.porDia.length > 0 && (
        <ReunioesAreaChart data={data.porDia} />
      )}

      {/* Tabela por SDR */}
      {data && (
        <SdrTable rows={data.porSdr} />
      )}

      {isLoading && (
        <div className="h-60 bg-card rounded-lg animate-pulse" />
      )}
    </div>
  );
}
