"use client";

import { BarChart3, TrendingDown, Target, DollarSign, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";

// ─── Preview KPI cards (illustrative, no real data) ───────────────────────────

const PREVIEW_KPIS = [
  { label: "ROAS", icon: TrendingDown, value: "—" },
  { label: "Custo / Lead", icon: Target, value: "—" },
  { label: "Custo / RA", icon: BarChart3, value: "—" },
  { label: "Custo / Won", icon: DollarSign, value: "—" },
];

const REQUIRED_VARS = [
  "META_ADS_ACCESS_TOKEN",
  "META_ADS_ACCOUNT_ID",
  "META_ADS_APP_ID",
];

interface CustosPendingProps {
  title: string;
  description?: string;
}

/**
 * Estado de aguardo de integração Meta Ads.
 *
 * Exibe preview das métricas que serão exibidas + variáveis necessárias.
 * Substituir por implementação real quando credenciais estiverem disponíveis.
 *
 * @see remaining-work.md Dia 19
 */
export function CustosPending({
  title,
  description = "Dashboard de custos com integração Meta Ads.",
}: CustosPendingProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {/* Aviso */}
      <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
        <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-amber-300">
            Aguardando credenciais Meta Ads
          </p>
          <p className="text-xs text-muted-foreground">
            Configure as variáveis de ambiente abaixo para ativar esta página.
          </p>
          <ul className="mt-2 space-y-1">
            {REQUIRED_VARS.map((v) => (
              <li key={v}>
                <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded text-amber-200">
                  {v}
                </code>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Preview KPIs (placeholder) */}
      <div>
        <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wide font-medium">
          Preview — métricas disponíveis após integração
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {PREVIEW_KPIS.map(({ label, icon: Icon, value }) => (
            <Card key={label} className="bg-card opacity-50">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
                <p className="text-2xl font-bold text-muted-foreground">{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Preview chart placeholders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {["Custo por Campanha (Meta Ads)", "Custo por Lead Qualificado"].map((label) => (
          <div
            key={label}
            className="h-60 rounded-lg border border-dashed border-border flex flex-col items-center justify-center gap-2 opacity-40"
          >
            <BarChart3 className="h-8 w-8 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="h-60 rounded-lg border border-dashed border-border flex flex-col items-center justify-center gap-2 opacity-40">
        <BarChart3 className="h-8 w-8 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Custo RA / RR / Won</p>
      </div>
    </div>
  );
}
