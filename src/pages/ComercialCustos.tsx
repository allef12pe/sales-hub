import { useState, useMemo } from "react";
import { RotateCcw } from "lucide-react";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import CustosFilters, { type CustosFilterValues } from "@/components/comercial/CustosFilters";
import ComparacaoPaineis, { type ComparableMetric } from "@/components/comercial/ComparacaoPaineis";
import CustoCampanhaChart from "@/components/custos/CustoCampanhaChart";
import CustoLeadsQualChart from "@/components/custos/CustoLeadsQualChart";
import CustoRaRrWonChart from "@/components/custos/CustoRaRrWonChart";
import AnalyticsCustos from "@/components/custos/AnalyticsCustos";
import { useMetaAds } from "@/hooks/useMetaAds";
import { useCustosDashboard } from "@/hooks/useCustosDashboard";
import { useCustosByDate } from "@/hooks/useCustosByDate";

const CUSTOS_METRICS: ComparableMetric[] = [
  {
    key: "custo_campanha", label: "Custo por Campanha", type: "currency",
    panelAData: [{ name: "Google", value: 15000 }, { name: "Meta", value: 12000 }, { name: "LinkedIn", value: 8000 }, { name: "Outros", value: 5000 }],
    panelBData: [{ name: "Google", value: 18000 }, { name: "Meta", value: 14000 }, { name: "LinkedIn", value: 9500 }, { name: "Outros", value: 6000 }],
  },
  {
    key: "custo_lead_qual", label: "Custo por Lead Qualificado", type: "currency",
    panelAData: [{ name: "Sem 1", value: 85 }, { name: "Sem 2", value: 92 }, { name: "Sem 3", value: 78 }, { name: "Sem 4", value: 88 }],
    panelBData: [{ name: "Sem 1", value: 105 }, { name: "Sem 2", value: 112 }, { name: "Sem 3", value: 98 }, { name: "Sem 4", value: 108 }],
  },
  {
    key: "custo_ra_rr_won", label: "Custo RA/RR/WON", type: "currency",
    panelAData: [{ name: "RA", value: 250 }, { name: "RR", value: 480 }, { name: "WON", value: 1200 }],
    panelBData: [{ name: "RA", value: 310 }, { name: "RR", value: 560 }, { name: "WON", value: 1450 }],
  },
];

const ComercialCustos = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const [filters, setFilters] = useState<CustosFilterValues>({
    campanha: "all",
    conjunto: "all",
    anuncio: "all",
  });

  const clearFilters = () => {
    setDateRange({ from: subDays(new Date(), 30), to: new Date() });
    setFilters({ campanha: "all", conjunto: "all", anuncio: "all" });
  };

  const dateFrom = dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined;
  const dateTo = dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined;

  const { data: metaResult, isLoading: isLoadingMeta } = useMetaAds(dateFrom, dateTo);
  const { data: custosData, isLoading: isLoadingCustos } = useCustosDashboard(dateFrom, dateTo);
  const { data: custosByDate, isLoading: isLoadingByDate } = useCustosByDate(dateFrom, dateTo);

  const metaAds = metaResult?.ads;
  const dailySpend = metaResult?.daily;

  const filteredAds = useMemo(() => {
    if (!metaAds) return [];
    let result = metaAds;
    if (filters.campanha !== "all")
      result = result.filter((a) => a.campaign_name === filters.campanha);
    if (filters.conjunto !== "all")
      result = result.filter((a) => a.adset_name === filters.conjunto);
    if (filters.anuncio !== "all")
      result = result.filter((a) => a.ad_name === filters.anuncio);
    return result;
  }, [metaAds, filters]);

  const totalSpend = useMemo(
    () => filteredAds.reduce((sum, a) => sum + a.spend, 0),
    [filteredAds]
  );

  const filteredDailySpend = useMemo(() => {
    if (!dailySpend) return [];
    let result = dailySpend;
    if (filters.campanha !== "all")
      result = result.filter((d) => d.campaign_name === filters.campanha);
    if (filters.conjunto !== "all")
      result = result.filter((d) => d.adset_name === filters.conjunto);
    if (filters.anuncio !== "all")
      result = result.filter((d) => d.ad_name === filters.anuncio);
    // Aggregate by date
    const byDate: Record<string, number> = {};
    for (const row of result) {
      byDate[row.date] = (byDate[row.date] || 0) + row.spend;
    }
    return Object.entries(byDate)
      .map(([date, spend]) => ({ date, spend, campaign_name: "", adset_name: "", ad_name: "" }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [dailySpend, filters]);

  const isLoading = isLoadingCustos || isLoadingMeta;

  const hasActiveFilters = filters.campanha !== "all" || filters.conjunto !== "all" || filters.anuncio !== "all";

  const filtersContent = (
    <CustosFilters
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      metaAds={metaAds}
      isLoadingMeta={isLoadingMeta}
      filters={filters}
      onFiltersChange={setFilters}
      onClearAll={hasActiveFilters ? clearFilters : undefined}
    />
  );

  const dashboardContent = (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CustoCampanhaChart
          dailySpend={filteredDailySpend}
          custosByDate={custosByDate ?? []}
          isLoading={isLoading || isLoadingByDate}
        />
        <CustoLeadsQualChart
          totalSpend={totalSpend}
          mql1Count={custosData?.mql1_count ?? 0}
          mql2Count={custosData?.mql2_count ?? 0}
          mql3Count={custosData?.mql3_count ?? 0}
          descarteCount={custosData?.descarte_count ?? 0}
          isLoading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CustoRaRrWonChart
          totalSpend={totalSpend}
          raCount={custosData?.ra_total ?? 0}
          rrCount={custosData?.rr_total ?? 0}
          wonCount={custosData?.won_count ?? 0}
          isLoading={isLoading}
        />
      </div>
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Custos"
      filtersContent={filtersContent}
      dashboardContent={dashboardContent}
      analyticsContent={<AnalyticsCustos />}
      comparacaoContent={
        <ComparacaoPaineis
          panelFilters={filtersContent}
          availableMetrics={CUSTOS_METRICS}
        />
      }
    />
  );
};

export default ComercialCustos;
