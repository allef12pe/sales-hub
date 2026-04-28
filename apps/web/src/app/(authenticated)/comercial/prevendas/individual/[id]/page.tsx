"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, User } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  useSdrIndividual,
  KpiCard,
  KpiCardSkeleton,
  ReunioesAreaChart,
} from "@/features/comercial";

// Converte histórico mensal para o formato do gráfico
function historicToChartData(h: { mes: string; ra: number; rr: number; noShow: number }[]) {
  return h.map((item) => ({
    data: `${item.mes}-01`,
    ra: item.ra,
    rr: item.rr,
    noShow: item.noShow,
  }));
}

export default function SdrIndividualPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading, isError } = useSdrIndividual(id);

  return (
    <div className="space-y-6">
      {/* Back */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 text-muted-foreground hover:text-foreground -ml-1"
        onClick={() => router.back()}
      >
        <ArrowLeft className="h-4 w-4" />
        Individual SDR
      </Button>

      {isLoading && (
        <>
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => <KpiCardSkeleton key={i} />)}
          </div>
        </>
      )}

      {isError && (
        <p className="text-sm text-destructive py-8">
          Erro ao carregar métricas do SDR.
        </p>
      )}

      {data && (
        <>
          {/* Profile */}
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{data.usuario.nome ?? "SDR"}</h2>
              <p className="text-sm text-muted-foreground">{data.usuario.email ?? "—"}</p>
            </div>
          </div>

          {/* KPIs — mês atual */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Mês atual
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <KpiCard label="RA" value={data.mesAtual.ra} />
              <KpiCard label="RR" value={data.mesAtual.rr} color="green" />
              <KpiCard label="No-Show" value={data.mesAtual.noShow} color="amber" />
              <KpiCard label="Taxa RR" value={`${data.mesAtual.taxaRR}%`} color={data.mesAtual.taxaRR >= 50 ? "green" : "amber"} />
              <KpiCard label="Taxa NS" value={`${data.mesAtual.taxaNoShow}%`} color={data.mesAtual.taxaNoShow < 20 ? "green" : "red"} />
            </div>
          </div>

          {/* KPIs — período */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Período selecionado
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <KpiCard label="RA" value={data.periodo.ra} />
              <KpiCard label="RR" value={data.periodo.rr} color="green" />
              <KpiCard label="No-Show" value={data.periodo.noShow} color="amber" />
              <KpiCard label="Taxa RR" value={`${data.periodo.taxaRR}%`} color={data.periodo.taxaRR >= 50 ? "green" : "amber"} />
              <KpiCard label="Taxa NS" value={`${data.periodo.taxaNoShow}%`} color={data.periodo.taxaNoShow < 20 ? "green" : "red"} />
            </div>
          </div>

          {/* Histórico mensal */}
          {data.historicoMensal.length > 0 && (
            <Card className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Histórico mensal</CardTitle>
              </CardHeader>
              <CardContent>
                <ReunioesAreaChart
                  data={historicToChartData(data.historicoMensal)}
                  title=""
                />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
