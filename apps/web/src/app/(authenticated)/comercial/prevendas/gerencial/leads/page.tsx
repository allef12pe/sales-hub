"use client";

import { useState, useMemo } from "react";
import { format, subDays } from "date-fns";
import type { DateRange as DayRange } from "react-day-picker";
import { Download } from "lucide-react";
import {
  useLeadsDashboard,
  useLeadsFilters,
  useLeads,
  LeadsFunnelChart,
  LeadsClassificationMatrix,
  LeadsVolumeChart,
  LeadsSeasonality,
  LeadsTopCampaigns,
  LeadsRevenueDonut,
  LeadsDashboardFilters,
} from "@/features/leads";
import { KpiCard, KpiCardSkeleton, KpiComparisonTable, type ComparisonMetricRow } from "@/features/comercial";
import { DateRangePickerWithShortcuts } from "@/features/funil";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { Card, CardContent } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";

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

function rangeToParams(r: DayRange | undefined) {
  return {
    startDate: r?.from ? toYMD(r.from) : undefined,
    endDate: r?.to ? toYMD(r.to) : undefined,
  };
}

function csvEscape(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  return /[,;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map(csvEscape).join(";")).join("\n");
  // BOM UTF-8 — Excel pt-BR abre CSV com acentos corretamente
  const BOM = String.fromCharCode(0xfeff);
  const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-1 h-5 rounded-sm bg-primary" />
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    </div>
  );
}

// ─── Tab: Métricas ────────────────────────────────────────────────────────────

function MetricsView({
  range,
  campaign,
  source,
  onRangeChange,
  onCampaignChange,
  onSourceChange,
}: {
  range: DayRange | undefined;
  campaign: string;
  source: string;
  onRangeChange: (r: DayRange | undefined) => void;
  onCampaignChange: (v: string) => void;
  onSourceChange: (v: string) => void;
}) {
  const { startDate, endDate } = rangeToParams(range);

  const filters = useLeadsFilters();
  const dashboard = useLeadsDashboard({
    startDate,
    endDate,
    campaign: campaign === "all" ? undefined : campaign,
    source: source === "all" ? undefined : source,
  });

  const d = dashboard.data;
  const isLoading = dashboard.isLoading;

  const mqlTotal = (d?.summary.mql1 ?? 0) + (d?.summary.mql2 ?? 0) + (d?.summary.mql3 ?? 0);
  const total = d?.summary.total ?? 0;
  const descarte = d?.summary.descarte ?? 0;
  const won = d?.funnel.won ?? 0;

  const taxaSucesso = total > 0 ? ((won / total) * 100).toFixed(1) : "0.0";
  const taxaMql = total > 0 ? ((mqlTotal / total) * 100).toFixed(1) : "0.0";
  const taxaDescarte = total > 0 ? ((descarte / total) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      {/* Filters */}
      <LeadsDashboardFilters
        range={range}
        onRangeChange={onRangeChange}
        campaigns={filters.data?.campaigns ?? []}
        sources={filters.data?.sources ?? []}
        campaign={campaign}
        onCampaignChange={onCampaignChange}
        source={source}
        onSourceChange={onSourceChange}
        isLoadingFilters={filters.isLoading}
      />

      {/* Error */}
      {dashboard.isError && (
        <p className="text-sm text-destructive">Erro ao carregar métricas de leads.</p>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : (
          <>
            <KpiCard label="Leads no Período" value={total.toLocaleString("pt-BR")} />
            <KpiCard
              label="Taxa de Sucesso"
              value={`${taxaSucesso}%`}
              sub={`${won.toLocaleString("pt-BR")} won`}
              color="green"
            />
            <KpiCard
              label="Taxa de MQL"
              value={`${taxaMql}%`}
              sub={`${mqlTotal.toLocaleString("pt-BR")} leads`}
            />
            <KpiCard
              label="Taxa de Descarte"
              value={`${taxaDescarte}%`}
              sub={`${descarte.toLocaleString("pt-BR")} leads`}
              color="amber"
            />
          </>
        )}
      </div>

      {/* Performance & Classification */}
      <div className="space-y-3">
        <SectionHeader title="Performance & Classification" />
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3">
            <LeadsFunnelChart data={d?.funnel ?? null} isLoading={isLoading} />
          </div>
          <div className="lg:col-span-2">
            <LeadsClassificationMatrix
              mql1={d?.summary.mql1 ?? 0}
              mql2={d?.summary.mql2 ?? 0}
              mql3={d?.summary.mql3 ?? 0}
              total={total}
              descarte={descarte}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>

      {/* Volume & Seasonality */}
      <div className="space-y-3">
        <SectionHeader title="Volume & Seasonality" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <LeadsVolumeChart data={d?.byDate ?? []} isLoading={isLoading} />
          <LeadsSeasonality data={d?.byHour ?? []} isLoading={isLoading} />
        </div>
      </div>

      {/* Top campaigns + Revenue donut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LeadsTopCampaigns
          campaigns={d?.topCampaigns ?? []}
          sources={d?.topSources ?? []}
          isLoading={isLoading}
        />
        <LeadsRevenueDonut data={d?.byFaturamento ?? []} isLoading={isLoading} />
      </div>
    </div>
  );
}

// ─── Tab: Análise ─────────────────────────────────────────────────────────────

function AnaliseView({ range }: { range: DayRange | undefined }) {
  const { startDate, endDate } = rangeToParams(range);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useLeads({
    startDate: startDate ? startDate + "T00:00:00.000Z" : undefined,
    endDate: endDate ? endDate + "T00:00:00.000Z" : undefined,
    page,
    pageSize: 50,
  });

  const exportRows = useMemo(() => {
    const header = ["Lead", "Nome", "Email", "Empresa", "Campanha", "Source", "Etapa", "SDR", "Criado em"];
    const body = (data?.data ?? []).map((l) => [
      l.leadNumber ?? "",
      l.nome ?? "",
      l.email ?? "",
      l.empresa ?? "",
      l.campaign ?? "",
      l.source ?? "",
      l.etapa?.nome ?? "",
      l.sdrName ?? "",
      l.createdAt,
    ]);
    return [header, ...body];
  }, [data]);

  if (isError) {
    return <p className="text-sm text-destructive py-8">Erro ao carregar leads.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {data ? `${data.total.toLocaleString("pt-BR")} leads no período` : "Carregando…"}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            downloadCsv(
              `leads-${startDate ?? "all"}_${endDate ?? "all"}.csv`,
              exportRows,
            )
          }
          disabled={!data || data.data.length === 0}
        >
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <Card className="bg-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Lead", "Nome", "Empresa", "Campanha", "Etapa", "SDR", "Criado em"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="h-4 bg-muted/30 rounded animate-pulse" />
                        </td>
                      </tr>
                    ))
                  : data?.data.map((l) => (
                      <tr key={l.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-2.5 font-mono text-xs">{l.leadNumber ?? "—"}</td>
                        <td className="px-4 py-2.5">{l.nome ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[140px]">{l.empresa ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[140px]">{l.campaign ?? "—"}</td>
                        <td className="px-4 py-2.5">{l.etapa?.nome ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{l.sdrName ?? "—"}</td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {new Date(l.createdAt).toLocaleDateString("pt-BR")}
                        </td>
                      </tr>
                    ))}
                {!isLoading && data?.data.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground text-sm">
                      Nenhum lead no período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <span className="text-xs text-muted-foreground">
            Página {data.page} de {data.totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Comparação ──────────────────────────────────────────────────────────

function ComparacaoView({ rangeA, rangeB }: { rangeA: DayRange; rangeB: DayRange }) {
  const paramsA = rangeToParams(rangeA);
  const paramsB = rangeToParams(rangeB);

  const a = useLeadsDashboard({ startDate: paramsA.startDate, endDate: paramsA.endDate });
  const b = useLeadsDashboard({ startDate: paramsB.startDate, endDate: paramsB.endDate });

  const isLoading = a.isLoading || b.isLoading;

  const rows: ComparisonMetricRow[] = useMemo(() => {
    if (!a.data || !b.data) return [];

    const mqlA = a.data.summary.mql1 + a.data.summary.mql2 + a.data.summary.mql3;
    const mqlB = b.data.summary.mql1 + b.data.summary.mql2 + b.data.summary.mql3;
    const mqlRateA = a.data.summary.total > 0 ? (mqlA / a.data.summary.total) * 100 : 0;
    const mqlRateB = b.data.summary.total > 0 ? (mqlB / b.data.summary.total) * 100 : 0;
    const descarteRateA = a.data.summary.total > 0 ? (a.data.summary.descarte / a.data.summary.total) * 100 : 0;
    const descarteRateB = b.data.summary.total > 0 ? (b.data.summary.descarte / b.data.summary.total) * 100 : 0;

    return [
      { label: "Total de Leads", valueA: a.data.summary.total, valueB: b.data.summary.total },
      { label: "MQL (total)", valueA: mqlA, valueB: mqlB },
      { label: "Taxa de MQL", valueA: mqlRateA, valueB: mqlRateB, suffix: "%", decimals: 1 },
      { label: "Taxa de Descarte", valueA: descarteRateA, valueB: descarteRateB, suffix: "%", decimals: 1, higherIsBetter: false },
      { label: "MQL1", valueA: a.data.summary.mql1, valueB: b.data.summary.mql1 },
      { label: "MQL2", valueA: a.data.summary.mql2, valueB: b.data.summary.mql2 },
      { label: "MQL3", valueA: a.data.summary.mql3, valueB: b.data.summary.mql3 },
      { label: "Descarte", valueA: a.data.summary.descarte, valueB: b.data.summary.descarte, higherIsBetter: false },
    ];
  }, [a.data, b.data]);

  if (a.isError || b.isError) {
    return <p className="text-sm text-destructive py-8">Erro ao carregar comparação.</p>;
  }

  if (isLoading) {
    return <div className="h-64 bg-card animate-pulse rounded-xl" />;
  }

  return (
    <KpiComparisonTable
      title="Leads — Período A × B"
      rows={rows}
      labelA={`${paramsA.startDate ?? "—"} → ${paramsA.endDate ?? "—"}`}
      labelB={`${paramsB.startDate ?? "—"} → ${paramsB.endDate ?? "—"}`}
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ComercialLeadsPage() {
  const [range, setRange] = useState<DayRange | undefined>(() => defaultRange());
  const [campaign, setCampaign] = useState("all");
  const [source, setSource] = useState("all");
  const [rangeA, setRangeA] = useState<DayRange | undefined>(() => previousRange(defaultRange()));
  const [rangeB, setRangeB] = useState<DayRange | undefined>(() => defaultRange());

  return (
    <div className="space-y-4">
      <Tabs defaultValue="metricas" className="w-full">
        <TabsList>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="analise">Análise</TabsTrigger>
          <TabsTrigger value="comparacao">Comparação</TabsTrigger>
        </TabsList>

        <TabsContent value="metricas" className="space-y-4 mt-4">
          <MetricsView
            range={range}
            campaign={campaign}
            source={source}
            onRangeChange={setRange}
            onCampaignChange={setCampaign}
            onSourceChange={setSource}
          />
        </TabsContent>

        <TabsContent value="analise" className="space-y-4 mt-4">
          <DateRangePickerWithShortcuts value={range} onChange={setRange} />
          <AnaliseView range={range} />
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
