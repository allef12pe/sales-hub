"use client";

import { useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import type { DateRange as DayRange } from "react-day-picker";
import {
  useFunilDashboard,
  useLeadsByCampaign,
  useMetaAds,
  DateRangePickerWithShortcuts,
  RoasCard,
  FaturamentoCard,
  FaturamentoLiquidoCard,
  TicketMedioCard,
  LeadsCampanhaChart,
  CampaignFilters,
  type CampaignFiltersValue,
} from "@/features/funil";
import {
  KpiComparisonTable,
  type ComparisonMetricRow,
} from "@/features/comercial";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { Card, CardContent } from "@/shared/ui/card";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toYMD(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

function defaultRange(daysBack = 29): DayRange {
  const to = new Date();
  const from = subDays(to, daysBack);
  return { from, to };
}

function previousRange(r: DayRange): DayRange {
  if (!r.from || !r.to) return defaultRange();
  const diffMs = r.to.getTime() - r.from.getTime();
  const prevTo = new Date(r.from.getTime() - 86_400_000);
  const prevFrom = new Date(prevTo.getTime() - diffMs);
  return { from: prevFrom, to: prevTo };
}

/** Soma do spend filtrado por campaign/adset/ad selecionados */
function sumSpend(
  ads: { campaign_name: string; adset_name: string; ad_name: string; spend: number }[],
  filters: CampaignFiltersValue,
): number {
  return ads
    .filter((a) => {
      if (filters.campanha !== "all" && a.campaign_name !== filters.campanha) return false;
      if (filters.conjunto !== "all" && a.adset_name !== filters.conjunto) return false;
      if (filters.anuncio !== "all" && a.ad_name !== filters.anuncio) return false;
      return true;
    })
    .reduce((acc, a) => acc + a.spend, 0);
}

// ─── Tab: Métricas ────────────────────────────────────────────────────────────

function MetricsView({
  range,
  filters,
  onFiltersChange,
}: {
  range: DayRange;
  filters: CampaignFiltersValue;
  onFiltersChange: (next: CampaignFiltersValue) => void;
}) {
  const startDate = range.from ? toYMD(range.from) : "";
  const endDate = range.to ? toYMD(range.to) : "";

  const dashboard = useFunilDashboard({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });
  const metaAds = useMetaAds({ dateFrom: startDate, dateTo: endDate });
  const leadsByCampaign = useLeadsByCampaign({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const totalSpend = useMemo(() => {
    if (!metaAds.data) return 0;
    return sumSpend(metaAds.data.ads, filters);
  }, [metaAds.data, filters]);

  const isLoading = dashboard.isLoading || metaAds.isLoading;
  const hasError = dashboard.isError || leadsByCampaign.isError;

  return (
    <div className="space-y-5">
      {/* Filtros campanha/conjunto/anúncio (depende de Meta Ads) */}
      <CampaignFilters
        ads={metaAds.data?.ads ?? []}
        value={filters}
        onChange={onFiltersChange}
        isLoading={metaAds.isLoading}
      />

      {metaAds.isError && (
        <Card className="bg-destructive/10 border-destructive">
          <CardContent className="pt-4 text-sm text-destructive">
            Erro ao buscar dados do Meta Ads.{" "}
            {metaAds.error instanceof Error ? metaAds.error.message : ""}
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <RoasCard
          faturamentoTotal={dashboard.data?.faturamentoTotal ?? 0}
          totalSpend={totalSpend}
          isLoading={isLoading}
        />
        <FaturamentoCard
          faturamento={dashboard.data?.faturamentoTotal ?? 0}
          metaGlobal={dashboard.data?.metaGlobal ?? 0}
          isLoading={isLoading}
        />
        <FaturamentoLiquidoCard
          faturamentoLiquido={dashboard.data?.faturamentoLiquido ?? 0}
          faturamentoTotal={dashboard.data?.faturamentoTotal ?? 0}
          metaGlobal={dashboard.data?.metaGlobal ?? 0}
          isLoading={isLoading}
        />
        <TicketMedioCard
          faturamentoBlack={dashboard.data?.faturamentoBlack ?? 0}
          wonCountBlack={dashboard.data?.wonCountBlack ?? 0}
          faturamentoXp={dashboard.data?.faturamentoXp ?? 0}
          wonCountXp={dashboard.data?.wonCountXp ?? 0}
          faturamentoTotal={dashboard.data?.faturamentoTotal ?? 0}
          wonCountTotal={dashboard.data?.wonCountTotal ?? 0}
          isLoading={isLoading}
        />
      </div>

      {/* Chart */}
      <LeadsCampanhaChart
        rows={leadsByCampaign.data?.data ?? []}
        isLoading={leadsByCampaign.isLoading}
      />

      {hasError && (
        <p className="text-sm text-destructive">Erro ao carregar métricas do funil.</p>
      )}
    </div>
  );
}

// ─── Tab: Analytics (placeholder) ─────────────────────────────────────────────

function AnalyticsView() {
  return (
    <Card className="bg-card">
      <CardContent className="py-16 text-center text-muted-foreground">
        <p className="text-sm">Análise detalhada — em breve.</p>
      </CardContent>
    </Card>
  );
}

// ─── Tab: Comparação ──────────────────────────────────────────────────────────

function ComparacaoView({ rangeA, rangeB }: { rangeA: DayRange; rangeB: DayRange }) {
  const startA = rangeA.from ? toYMD(rangeA.from) : "";
  const endA = rangeA.to ? toYMD(rangeA.to) : "";
  const startB = rangeB.from ? toYMD(rangeB.from) : "";
  const endB = rangeB.to ? toYMD(rangeB.to) : "";

  const a = useFunilDashboard({ startDate: startA, endDate: endA });
  const b = useFunilDashboard({ startDate: startB, endDate: endB });
  const adsA = useMetaAds({ dateFrom: startA, dateTo: endA });
  const adsB = useMetaAds({ dateFrom: startB, dateTo: endB });

  const isLoading = a.isLoading || b.isLoading || adsA.isLoading || adsB.isLoading;

  const rows: ComparisonMetricRow[] = useMemo(() => {
    if (!a.data || !b.data) return [];
    const spendA = adsA.data?.ads.reduce((acc, x) => acc + x.spend, 0) ?? 0;
    const spendB = adsB.data?.ads.reduce((acc, x) => acc + x.spend, 0) ?? 0;
    const roasA = spendA > 0 ? a.data.faturamentoTotal / spendA : 0;
    const roasB = spendB > 0 ? b.data.faturamentoTotal / spendB : 0;
    const ticketA = a.data.wonCountTotal > 0 ? a.data.faturamentoTotal / a.data.wonCountTotal : 0;
    const ticketB = b.data.wonCountTotal > 0 ? b.data.faturamentoTotal / b.data.wonCountTotal : 0;

    return [
      { label: "Faturamento Total", valueA: a.data.faturamentoTotal, valueB: b.data.faturamentoTotal, suffix: " R$", decimals: 0 },
      { label: "Faturamento Líquido", valueA: a.data.faturamentoLiquido, valueB: b.data.faturamentoLiquido, suffix: " R$", decimals: 0 },
      { label: "Investimento (Meta)", valueA: spendA, valueB: spendB, suffix: " R$", decimals: 0, higherIsBetter: false },
      { label: "ROAS", valueA: roasA, valueB: roasB, suffix: "x", decimals: 2 },
      { label: "Vendas (Won)", valueA: a.data.wonCountTotal, valueB: b.data.wonCountTotal },
      { label: "Won BLACK", valueA: a.data.wonCountBlack, valueB: b.data.wonCountBlack },
      { label: "Won XP", valueA: a.data.wonCountXp, valueB: b.data.wonCountXp },
      { label: "Ticket Médio", valueA: ticketA, valueB: ticketB, suffix: " R$", decimals: 2 },
    ];
  }, [a.data, b.data, adsA.data, adsB.data]);

  if (a.isError || b.isError) {
    return <p className="text-sm text-destructive">Erro ao carregar comparação.</p>;
  }

  if (isLoading) {
    return <div className="h-64 bg-card animate-pulse rounded-xl" />;
  }

  return (
    <KpiComparisonTable
      title="Funil Comercial — Período A × B"
      rows={rows}
      labelA={`${startA} → ${endA}`}
      labelB={`${startB} → ${endB}`}
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ComercialFunilPage() {
  const [range, setRange] = useState<DayRange | undefined>(() => defaultRange());
  const [filters, setFilters] = useState<CampaignFiltersValue>({
    campanha: "all",
    conjunto: "all",
    anuncio: "all",
  });
  const [rangeA, setRangeA] = useState<DayRange | undefined>(() => previousRange(defaultRange()));
  const [rangeB, setRangeB] = useState<DayRange | undefined>(() => defaultRange());

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Funil Comercial</h1>
          <p className="text-sm text-muted-foreground">
            Faturamento, ROAS, ticket médio e leads por anúncio (Meta Ads).
          </p>
        </div>
      </div>

      <Tabs defaultValue="metricas" className="w-full">
        <TabsList>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="comparacao">Comparação</TabsTrigger>
        </TabsList>

        <TabsContent value="metricas" className="space-y-4 mt-4">
          <DateRangePickerWithShortcuts value={range} onChange={setRange} />
          <MetricsView
            range={range ?? defaultRange()}
            filters={filters}
            onFiltersChange={setFilters}
          />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4 mt-4">
          <DateRangePickerWithShortcuts value={range} onChange={setRange} />
          <AnalyticsView />
        </TabsContent>

        <TabsContent value="comparacao" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Período A</p>
              <DateRangePickerWithShortcuts value={rangeA} onChange={setRangeA} />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Período B</p>
              <DateRangePickerWithShortcuts value={rangeB} onChange={setRangeB} />
            </div>
          </div>
          <ComparacaoView
            rangeA={rangeA ?? defaultRange()}
            rangeB={rangeB ?? defaultRange()}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
