"use client";

import {
  ResponsiveContainer,
  FunnelChart,
  Funnel,
  LabelList,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import type { AtendimentoMetrics, LeadsMetrics } from "@sales-hub/contracts";

// ─── Palette ──────────────────────────────────────────────────────────────────

const FUNNEL_COLORS = ["#FFBF00", "#F59E0B", "#D97706", "#B45309"];
const BAR_COLOR = "#FFBF00";

// ─── Conversion Funnel ────────────────────────────────────────────────────────

interface ConversionFunnelProps {
  data: AtendimentoMetrics;
}

export function ConversionFunnel({ data }: ConversionFunnelProps) {
  const stages = [
    { name: "Leads", value: data.leadsTotal, fill: FUNNEL_COLORS[0] },
    { name: "RA (agendadas)", value: data.raTotal, fill: FUNNEL_COLORS[1] },
    { name: "RR (realizadas)", value: data.rrTotal, fill: FUNNEL_COLORS[2] },
    { name: "Won (fechadas)", value: data.wonTotal, fill: FUNNEL_COLORS[3] },
  ];

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Funil de Conversão</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <FunnelChart>
            <Tooltip
              formatter={(value: number, name: string) => [
                value.toLocaleString("pt-BR"),
                name,
              ]}
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "6px",
                fontSize: "12px",
              }}
            />
            <Funnel
              dataKey="value"
              data={stages}
              isAnimationActive
            >
              {stages.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill ?? BAR_COLOR} />
              ))}
              <LabelList
                position="right"
                content={({ value, name }) => (
                  <text
                    fill="hsl(var(--foreground))"
                    fontSize={11}
                    dominantBaseline="middle"
                  >
                    {name}: {typeof value === "number" ? value.toLocaleString("pt-BR") : value}
                  </text>
                )}
              />
            </Funnel>
          </FunnelChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// ─── Pipeline by stage bar chart ──────────────────────────────────────────────

interface PipelineBarProps {
  data: LeadsMetrics["porEtapa"];
}

export function PipelineBarChart({ data }: PipelineBarProps) {
  const chartData = data.map((e) => ({
    name: e.etapaNome ?? `Etapa ${e.etapaId}`,
    count: e.count,
  }));

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Pipeline por Etapa</CardTitle>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum dado de pipeline disponível.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={chartData}
              margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
              barCategoryGap="30%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [value.toLocaleString("pt-BR"), "Leads"]}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill={BAR_COLOR} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Conversion rate table ────────────────────────────────────────────────────

interface ConversionTableProps {
  data: AtendimentoMetrics;
}

function pct(n: number, d: number): string {
  if (d === 0) return "—";
  return `${((n / d) * 100).toFixed(1)}%`;
}

export function ConversionTable({ data }: ConversionTableProps) {
  const rows = [
    {
      de: "Leads",
      para: "RA (Agendadas)",
      de_n: data.leadsTotal,
      para_n: data.raTotal,
      taxa: pct(data.raTotal, data.leadsTotal),
    },
    {
      de: "RA (Agendadas)",
      para: "RR (Realizadas)",
      de_n: data.raTotal,
      para_n: data.rrTotal,
      taxa: pct(data.rrTotal, data.raTotal),
    },
    {
      de: "RA (Agendadas)",
      para: "No-Show",
      de_n: data.raTotal,
      para_n: data.noshowTotal,
      taxa: pct(data.noshowTotal, data.raTotal),
    },
    {
      de: "RR (Realizadas)",
      para: "Won (Fechadas)",
      de_n: data.rrTotal,
      para_n: data.wonTotal,
      taxa: pct(data.wonTotal, data.rrTotal),
    },
  ];

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Taxas de Conversão</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground text-xs">
                <th className="text-left pb-2">Etapa De</th>
                <th className="text-left pb-2">Etapa Para</th>
                <th className="text-right pb-2">De</th>
                <th className="text-right pb-2">Para</th>
                <th className="text-right pb-2">Taxa</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-border/50 last:border-0">
                  <td className="py-2 text-muted-foreground">{r.de}</td>
                  <td className="py-2">{r.para}</td>
                  <td className="py-2 text-right text-muted-foreground">
                    {r.de_n.toLocaleString("pt-BR")}
                  </td>
                  <td className="py-2 text-right">
                    {r.para_n.toLocaleString("pt-BR")}
                  </td>
                  <td className="py-2 text-right font-semibold text-primary">
                    {r.taxa}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
