"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, User, DollarSign } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { useCloserIndividual, KpiCard, KpiCardSkeleton } from "@/features/comercial";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from "recharts";

function formatValor(v: string): string {
  const n = parseFloat(v);
  if (isNaN(n)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
}

export default function CloserIndividualPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading, isError } = useCloserIndividual(id);

  return (
    <div className="space-y-6">
      <Button
        variant="ghost" size="sm"
        className="gap-1.5 text-muted-foreground hover:text-foreground -ml-1"
        onClick={() => router.back()}
      >
        <ArrowLeft className="h-4 w-4" />
        Individual Closer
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)}
          </div>
        </>
      )}

      {isError && (
        <p className="text-sm text-destructive py-8">Erro ao carregar métricas do Closer.</p>
      )}

      {data && (
        <>
          {/* Profile */}
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
              <User className="h-7 w-7 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{data.usuario.nome ?? "Closer"}</h2>
              <p className="text-sm text-muted-foreground">{data.usuario.email ?? "—"}</p>
            </div>
          </div>

          {/* KPIs mês atual */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Mês atual</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <KpiCard label="RR" value={data.mesAtual.rr} />
              <KpiCard label="Won" value={data.mesAtual.won} color="green" />
              <KpiCard label="Taxa Won" value={`${data.mesAtual.taxaWon}%`} color={data.mesAtual.taxaWon >= 40 ? "green" : "amber"} />
              <KpiCard label="Valor Total" value={formatValor(data.mesAtual.valorTotal)} color="green" />
            </div>
          </div>

          {/* KPIs período */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Período selecionado</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <KpiCard label="RR" value={data.periodo.rr} />
              <KpiCard label="Won" value={data.periodo.won} color="green" />
              <KpiCard label="Taxa Won" value={`${data.periodo.taxaWon}%`} color={data.periodo.taxaWon >= 40 ? "green" : "amber"} />
              <KpiCard label="Valor Total" value={formatValor(data.periodo.valorTotal)} color="green" />
            </div>
          </div>

          {/* Histórico mensal */}
          {data.historicoMensal.length > 0 && (
            <Card className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-primary" />
                  Histórico mensal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={data.historicoMensal.map((h) => ({ ...h, valorK: parseFloat(h.valorTotal) / 1000 }))}
                    margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 14%)" />
                    <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "hsl(0 0% 45%)" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "hsl(0 0% 7%)", border: "1px solid hsl(0 0% 14%)", borderRadius: "0.5rem", fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="rr" name="RR" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="won" name="Won" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
