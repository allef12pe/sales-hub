"use client";

import { useState } from "react";
import { useLeadsMetrics, KpiCard, KpiCardSkeleton } from "@/features/comercial";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

function toISO(d: Date) {
  return d.toISOString().split("T")[0] + "T00:00:00.000Z";
}
function defaultRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return { startDate: toISO(start), endDate: toISO(end) };
}

export default function ComercialLeadsPage() {
  const [range] = useState(defaultRange);
  const { data, isLoading, isError } = useLeadsMetrics(range);

  if (isError) {
    return <p className="text-sm text-destructive py-8">Erro ao carregar métricas de leads.</p>;
  }

  return (
    <div className="space-y-6">

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : data ? (
          <>
            <KpiCard label="Leads no Período" value={data.totalPeriodo.toLocaleString("pt-BR")} />
            <KpiCard
              label="Etapas no Funil"
              value={data.porEtapa.length}
              sub="etapas ativas"
            />
            <KpiCard
              label="Top Campanha"
              value={data.topCampaigns[0]?.count ?? 0}
              sub={data.topCampaigns[0]?.campaign ?? "—"}
              color="green"
            />
            <KpiCard
              label="Campanhas Únicas"
              value={data.topCampaigns.length}
              sub="campanhas ativas"
            />
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Por Etapa */}
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Leads por Etapa do Funil</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="h-40 animate-pulse bg-muted/20 m-4 rounded" />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Etapa</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Leads</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">%</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.porEtapa ?? [])
                    .sort((a, b) => b.count - a.count)
                    .map((e) => (
                      <tr key={e.etapaId} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-2.5 font-medium">{e.etapaNome ?? `Etapa ${e.etapaId}`}</td>
                        <td className="px-4 py-2.5 text-right">{e.count.toLocaleString("pt-BR")}</td>
                        <td className="px-4 py-2.5 text-right text-muted-foreground">
                          {data && data.totalPeriodo > 0
                            ? ((e.count / data.totalPeriodo) * 100).toFixed(1) + "%"
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  {data?.porEtapa.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground text-sm">
                        Nenhum dado disponível.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        {/* Top Campanhas */}
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Top Campanhas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="h-40 animate-pulse bg-muted/20 m-4 rounded" />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Campanha</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Leads</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.topCampaigns ?? []).map((c, i) => (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-2.5 font-medium truncate max-w-[180px]">
                        {c.campaign ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right">{c.count.toLocaleString("pt-BR")}</td>
                    </tr>
                  ))}
                  {data?.topCampaigns.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-4 py-6 text-center text-muted-foreground text-sm">
                        Nenhum dado disponível.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Por Faturamento */}
      {data && data.porFaturamento.length > 0 && (
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Distribuição por Faturamento</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Faturamento</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Leads</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">%</th>
                  </tr>
                </thead>
                <tbody>
                  {data.porFaturamento
                    .sort((a, b) => b.count - a.count)
                    .map((f, i) => (
                      <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-2.5 font-medium">{f.faturamento ?? "—"}</td>
                        <td className="px-4 py-2.5 text-right">{f.count.toLocaleString("pt-BR")}</td>
                        <td className="px-4 py-2.5 text-right text-muted-foreground">
                          {data.totalPeriodo > 0
                            ? ((f.count / data.totalPeriodo) * 100).toFixed(1) + "%"
                            : "—"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
