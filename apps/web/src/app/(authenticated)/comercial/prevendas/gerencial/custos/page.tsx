"use client";

import { useState, useMemo } from "react";
import { format, subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { Button } from "@/shared/ui/button";
import { CustosPeriodChart, CustosFilters, useCustosDashboard, useCustosFilters } from "@/features/custos";
import type { CustosDashboard } from "@sales-hub/contracts";

// ── Helpers ────────────────────────────────────────────────────────────────

const DEFAULT_FROM = subDays(new Date(), 29);
const DEFAULT_TO = new Date();

function toYMD(d: Date) {
  return format(d, "yyyy-MM-dd");
}

function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(v);
}

// ── Granularity toggle ─────────────────────────────────────────────────────

type Granularity = "day" | "week" | "month";

interface GranToggleProps {
  value: Granularity;
  onChange: (v: Granularity) => void;
}

function GranularityToggle({ value, onChange }: GranToggleProps) {
  const opts: { label: string; val: Granularity }[] = [
    { label: "Dia", val: "day" },
    { label: "Semana", val: "week" },
    { label: "Mês", val: "month" },
  ];
  return (
    <div className="flex rounded-md border overflow-hidden">
      {opts.map((o) => (
        <button
          key={o.val}
          onClick={() => onChange(o.val)}
          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
            value === o.val
              ? "bg-primary text-primary-foreground"
              : "bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ── KPI card ───────────────────────────────────────────────────────────────

interface KpiProps {
  label: string;
  value: string;
  sub?: string;
  isLoading: boolean;
  accent?: "default" | "green" | "amber" | "red";
}

const accentClass: Record<string, string> = {
  default: "border-l-primary",
  green: "border-l-green-500",
  amber: "border-l-amber-500",
  red: "border-l-red-500",
};

function CustoKpi({ label, value, sub, isLoading, accent = "default" }: KpiProps) {
  return (
    <Card className={`border-l-4 ${accentClass[accent]}`}>
      <CardContent className="pt-5 pb-4">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        {isLoading ? (
          <Skeleton className="h-7 w-24 mt-1" />
        ) : (
          <p className="text-2xl font-bold tabular-nums">{value}</p>
        )}
        {sub && !isLoading && (
          <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Section header ─────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="h-5 w-1 rounded-full bg-primary" />
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    </div>
  );
}

// ── Main view ──────────────────────────────────────────────────────────────

interface MetricsViewProps {
  data: CustosDashboard | undefined;
  isLoading: boolean;
  granularity: Granularity;
  onGranularityChange: (v: Granularity) => void;
}

function MetricsView({ data, isLoading, granularity, onGranularityChange }: MetricsViewProps) {
  const kpis1 = useMemo(
    () => [
      {
        label: "Total Investido",
        value: data ? fmt(data.totalSpend) : "—",
        sub: undefined,
        accent: "default" as const,
      },
      {
        label: "Custo por Lead",
        value: data ? fmt(data.cpl) : "—",
        sub: data ? `${data.leads.toLocaleString("pt-BR")} leads` : undefined,
        accent: "default" as const,
      },
      {
        label: "Custo por Lead Qualificado",
        value: data ? fmt(data.cplq) : "—",
        sub: data ? `${data.mql.toLocaleString("pt-BR")} MQLs` : undefined,
        accent: "green" as const,
      },
      {
        label: "Custo por No-Show",
        value: data ? fmt(data.cpNoshow) : "—",
        sub: data ? `${data.noshow.toLocaleString("pt-BR")} no-shows` : undefined,
        accent: "red" as const,
      },
    ],
    [data],
  );

  const kpis2 = useMemo(
    () => [
      {
        label: "Custo por RA",
        value: data ? fmt(data.cpra) : "—",
        sub: data ? `${data.ra.toLocaleString("pt-BR")} agendadas` : undefined,
        accent: "amber" as const,
      },
      {
        label: "Custo por RR",
        value: data ? fmt(data.cprr) : "—",
        sub: data ? `${data.rr.toLocaleString("pt-BR")} realizadas` : undefined,
        accent: "amber" as const,
      },
      {
        label: "Custo por Won",
        value: data ? fmt(data.cpwon) : "—",
        sub: data ? `${data.won.toLocaleString("pt-BR")} fechamentos` : undefined,
        accent: "green" as const,
      },
    ],
    [data],
  );

  return (
    <div className="space-y-6">
      {/* KPI Row 1 */}
      <div>
        <SectionHeader title="Investimento & Custo por Lead" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis1.map((k) => (
            <CustoKpi key={k.label} {...k} isLoading={isLoading} />
          ))}
        </div>
      </div>

      {/* KPI Row 2 */}
      <div>
        <SectionHeader title="Custo por Etapa de Funil" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {kpis2.map((k) => (
            <CustoKpi key={k.label} {...k} isLoading={isLoading} />
          ))}
        </div>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-sm font-semibold">
              Custo por Lead / No-Show ao longo do tempo
            </CardTitle>
            <GranularityToggle value={granularity} onChange={onGranularityChange} />
          </div>
        </CardHeader>
        <CardContent>
          <CustosPeriodChart data={data?.byPeriod ?? []} isLoading={isLoading} />
        </CardContent>
      </Card>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function PreVendasCustosPage() {
  const [range, setRange] = useState<DateRange | undefined>({
    from: DEFAULT_FROM,
    to: DEFAULT_TO,
  });
  const [campaign, setCampaign] = useState("");
  const [adset, setAdset] = useState("");
  const [ad, setAd] = useState("");
  const [granularity, setGranularity] = useState<Granularity>("day");

  const startDate = range?.from ? toYMD(range.from) : undefined;
  const endDate = range?.to ? toYMD(range.to) : undefined;

  const { data, isLoading, isError, refetch } = useCustosDashboard({
    startDate,
    endDate,
    campaign: campaign || undefined,
    adset: adset || undefined,
    ad: ad || undefined,
    granularity,
  });

  const { data: filters, isLoading: isLoadingFilters } = useCustosFilters(startDate, endDate);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-lg font-bold">Métricas de Custos</h1>
        <p className="text-sm text-muted-foreground">
          Custo por lead, lead qualificado, RA, RR e Won — integração Meta Ads.
        </p>
      </div>

      {/* Filters */}
      <CustosFilters
        range={range}
        onRangeChange={setRange}
        campaign={campaign}
        onCampaignChange={setCampaign}
        adset={adset}
        onAdsetChange={setAdset}
        ad={ad}
        onAdChange={setAd}
        filters={filters}
        isLoadingFilters={isLoadingFilters}
      />

      {isError ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-3 text-center">
            <p className="text-sm font-medium text-destructive">
              Erro ao carregar dados de custos
            </p>
            <p className="text-xs text-muted-foreground">
              Verifique se META_ACCESS_TOKEN e META_AD_ACCOUNT_ID estão configurados.
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      ) : (
        <MetricsView
          data={data}
          isLoading={isLoading}
          granularity={granularity}
          onGranularityChange={setGranularity}
        />
      )}
    </div>
  );
}
