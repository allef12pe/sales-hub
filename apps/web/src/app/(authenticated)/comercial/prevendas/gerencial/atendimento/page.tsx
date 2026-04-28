"use client";

import { useState } from "react";
import { Clock, TrendingUp } from "lucide-react";
import { useAtendimentoMetrics, KpiCard, KpiCardSkeleton } from "@/features/comercial";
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

function AvgDaysCard({ label, days }: { label: string; days: number | null }) {
  return (
    <Card className="bg-card">
      <CardContent className="pt-4">
        <div className="flex items-start gap-3">
          <Clock className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold mt-0.5">
              {days != null ? days.toFixed(1) : "—"}
            </p>
            <p className="text-xs text-muted-foreground">dias em média</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ComercialAtendimentoPage() {
  const [range] = useState(defaultRange);
  const { data, isLoading, isError } = useAtendimentoMetrics(range);

  if (isError) {
    return <p className="text-sm text-destructive py-8">Erro ao carregar métricas de atendimento.</p>;
  }

  return (
    <div className="space-y-6">

      {/* KPIs principais */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : data ? (
          <>
            <KpiCard label="Leads no Período" value={data.leadsTotal.toLocaleString("pt-BR")} />
            <KpiCard label="Reuniões Agendadas (RA)" value={data.raTotal} />
            <KpiCard label="Reuniões Realizadas (RR)" value={data.rrTotal} color="green" />
            <KpiCard label="No-Show" value={data.noshowTotal} color="amber" />
            <KpiCard label="Vendas (Won)" value={data.wonTotal} color="green" />
          </>
        ) : null}
      </div>

      {/* Taxas de conversão */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : data ? (
          <>
            <KpiCard
              label="Taxa RA"
              value={`${data.taxaRA}%`}
              sub="RA / Leads"
              color={data.taxaRA >= 5 ? "green" : "amber"}
            />
            <KpiCard
              label="Taxa RR"
              value={`${data.taxaRR}%`}
              sub="RR / RA"
              color={data.taxaRR >= 50 ? "green" : data.taxaRR >= 35 ? "amber" : "red"}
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

      {/* Tempo médio */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Tempo Médio de Conversão</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {isLoading ? (
            Array.from({ length: 2 }).map((_, i) => <KpiCardSkeleton key={i} />)
          ) : data ? (
            <>
              <AvgDaysCard label="Lead → Primeira Reunião" days={data.avgLeadToRaDays} />
              <AvgDaysCard label="Lead → Venda (Won)" days={data.avgLeadToWonDays} />
            </>
          ) : null}
        </div>
      </div>

      {/* Funil visual */}
      {data && !isLoading && (
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Funil de Conversão</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[
                { label: "Leads", value: data.leadsTotal, color: "bg-primary/20" },
                { label: "Reuniões Agendadas (RA)", value: data.raTotal, color: "bg-blue-500/20" },
                { label: "Reuniões Realizadas (RR)", value: data.rrTotal, color: "bg-emerald-500/20" },
                { label: "Vendas (Won)", value: data.wonTotal, color: "bg-emerald-500/40" },
              ].map((step) => {
                const pct = data.leadsTotal > 0
                  ? Math.round((step.value / data.leadsTotal) * 100)
                  : 0;
                return (
                  <div key={step.label} className="flex items-center gap-3">
                    <div className="w-32 text-xs text-muted-foreground text-right shrink-0">
                      {step.label}
                    </div>
                    <div className="flex-1 bg-muted/30 rounded-full h-6 overflow-hidden">
                      <div
                        className={`h-full ${step.color} flex items-center justify-end pr-2 rounded-full transition-all`}
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      >
                        <span className="text-xs font-medium">{step.value.toLocaleString("pt-BR")}</span>
                      </div>
                    </div>
                    <div className="w-10 text-xs text-muted-foreground shrink-0">{pct}%</div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
