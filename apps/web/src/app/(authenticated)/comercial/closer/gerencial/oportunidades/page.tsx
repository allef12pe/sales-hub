"use client";

import { useState } from "react";
import { useCloserGerencial, KpiCard, KpiCardSkeleton, CloserTable } from "@/features/comercial";

function toISO(d: Date): string {
  return d.toISOString().split("T")[0] + "T00:00:00.000Z";
}

function defaultRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return { startDate: toISO(start), endDate: toISO(end) };
}

export default function CloserOportunidadesPage() {
  const [range] = useState(defaultRange);
  const { data, isLoading, isError } = useCloserGerencial(range);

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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : data ? (
          <>
            <KpiCard label="Reuniões Realizadas (RR)" value={data.totalRR} />
            <KpiCard label="Vendas (Won)" value={data.totalWon} color="green" />
            <KpiCard
              label="Receita Total"
              value={parseFloat(data.valorTotal).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
              color="green"
            />
            <KpiCard
              label="Taxa Won"
              value={`${data.taxaWon}%`}
              sub="Won / RR"
              color={data.taxaWon >= 30 ? "green" : data.taxaWon >= 20 ? "amber" : "red"}
            />
          </>
        ) : null}
      </div>

      {/* Tabela por Closer */}
      {isLoading ? (
        <div className="h-48 bg-card rounded-lg animate-pulse" />
      ) : data ? (
        <CloserTable rows={data.porCloser} />
      ) : null}
    </div>
  );
}
