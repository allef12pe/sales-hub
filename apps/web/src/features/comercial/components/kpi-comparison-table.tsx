"use client";

import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";

export interface ComparisonMetricRow {
  /** Nome do KPI (ex: "Total de Leads", "Taxa RR") */
  label: string;
  /** Valor do período A */
  valueA: number | null;
  /** Valor do período B */
  valueB: number | null;
  /** Sufixo opcional (ex: "%", "dias") */
  suffix?: string;
  /** Higher é melhor? Default true. Ex: No-Show usa false (menos é melhor) */
  higherIsBetter?: boolean;
  /** Casas decimais (default 0) */
  decimals?: number;
}

interface Props {
  title?: string;
  rows: ComparisonMetricRow[];
  labelA?: string;
  labelB?: string;
}

function formatValue(value: number | null, suffix: string | undefined, decimals: number): string {
  if (value == null) return "—";
  const formatted = value.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return suffix ? `${formatted}${suffix}` : formatted;
}

function computeDelta(a: number | null, b: number | null): { abs: number | null; pct: number | null } {
  if (a == null || b == null) return { abs: null, pct: null };
  const abs = b - a;
  const pct = a === 0 ? null : (abs / Math.abs(a)) * 100;
  return { abs, pct };
}

export function KpiComparisonTable({ title = "Comparação A × B", rows, labelA = "Período A", labelB = "Período B" }: Props) {
  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Métrica</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">{labelA}</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">{labelB}</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Δ</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Δ %</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const decimals = r.decimals ?? 0;
                const higherIsBetter = r.higherIsBetter ?? true;
                const { abs, pct } = computeDelta(r.valueA, r.valueB);

                let trendColor = "text-muted-foreground";
                let TrendIcon: typeof ArrowUp = ArrowRight;
                if (abs != null && abs !== 0) {
                  const positive = abs > 0;
                  const isGood = (positive && higherIsBetter) || (!positive && !higherIsBetter);
                  trendColor = isGood ? "text-emerald-500" : "text-destructive";
                  TrendIcon = positive ? ArrowUp : ArrowDown;
                }

                return (
                  <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatValue(r.valueA, r.suffix, decimals)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatValue(r.valueB, r.suffix, decimals)}
                    </td>
                    <td className={cn("px-4 py-2.5 text-right tabular-nums", trendColor)}>
                      <span className="inline-flex items-center gap-1 justify-end">
                        <TrendIcon className="h-3 w-3" />
                        {abs != null
                          ? `${abs > 0 ? "+" : ""}${abs.toLocaleString("pt-BR", {
                              minimumFractionDigits: decimals,
                              maximumFractionDigits: decimals,
                            })}${r.suffix ?? ""}`
                          : "—"}
                      </span>
                    </td>
                    <td className={cn("px-4 py-2.5 text-right tabular-nums", trendColor)}>
                      {pct != null ? `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground text-sm">
                    Sem dados para comparar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
