import { useState, useMemo } from "react";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import CustosFilters, { type CustosFilterValues } from "@/components/comercial/CustosFilters";
import RoasCard from "@/components/custos/RoasCard";
import FaturamentoCard from "@/components/custos/FaturamentoCard";
import FaturamentoLiquidoCard from "@/components/custos/FaturamentoLiquidoCard";
import TicketMedioCard from "@/components/custos/TicketMedioCard";
import LeadsCampanhaChart from "@/components/custos/LeadsCampanhaChart";
import { useMetaAds } from "@/hooks/useMetaAds";
import { useCustosDashboard } from "@/hooks/useCustosDashboard";
import ComparacaoPaineis, { type ComparableMetric } from "@/components/comercial/ComparacaoPaineis";

const FUNIL_METRICS: ComparableMetric[] = [
  {
    key: "roas", label: "ROAS", type: "number",
    panelAData: [{ name: "Sem 1", value: 4.2 }, { name: "Sem 2", value: 3.8 }, { name: "Sem 3", value: 4.5 }, { name: "Sem 4", value: 4.1 }],
    panelBData: [{ name: "Sem 1", value: 3.5 }, { name: "Sem 2", value: 3.2 }, { name: "Sem 3", value: 3.8 }, { name: "Sem 4", value: 3.4 }],
  },
  {
    key: "faturamento", label: "Faturamento", type: "currency",
    panelAData: [{ name: "Sem 1", value: 120000 }, { name: "Sem 2", value: 115000 }, { name: "Sem 3", value: 135000 }, { name: "Sem 4", value: 125000 }],
    panelBData: [{ name: "Sem 1", value: 95000 }, { name: "Sem 2", value: 102000 }, { name: "Sem 3", value: 98000 }, { name: "Sem 4", value: 105000 }],
  },
  {
    key: "ticket_medio", label: "Ticket Médio", type: "currency",
    panelAData: [{ name: "Sem 1", value: 8500 }, { name: "Sem 2", value: 7800 }, { name: "Sem 3", value: 9200 }, { name: "Sem 4", value: 8100 }],
    panelBData: [{ name: "Sem 1", value: 7200 }, { name: "Sem 2", value: 6900 }, { name: "Sem 3", value: 7800 }, { name: "Sem 4", value: 7100 }],
  },
  {
    key: "leads_campanha", label: "Leads por Campanha", type: "number",
    panelAData: [{ name: "Google", value: 3200 }, { name: "Meta", value: 2800 }, { name: "LinkedIn", value: 1500 }, { name: "Outros", value: 980 }],
    panelBData: [{ name: "Google", value: 2600 }, { name: "Meta", value: 2400 }, { name: "LinkedIn", value: 1200 }, { name: "Outros", value: 850 }],
  },
];

const ComercialFunil = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const [filters, setFilters] = useState<CustosFilterValues>({
    campanha: "all",
    conjunto: "all",
    anuncio: "all",
    closer: "all",
  });

  const dateFrom = dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined;
  const dateTo = dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined;

  const { data: metaResult, isLoading: isLoadingMeta } = useMetaAds(dateFrom, dateTo);
  const { data: custosData, isLoading: isLoadingCustos } = useCustosDashboard(dateFrom, dateTo);

  const metaAds = metaResult?.ads;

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

  const isLoading = isLoadingCustos || isLoadingMeta;

  // Hide closer filter for this page
  const filtersContent = (
    <CustosFilters
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      metaAds={metaAds}
      isLoadingMeta={isLoadingMeta}
      filters={filters}
      onFiltersChange={setFilters}
      hideCloser
    />
  );

  const dashboardContent = (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <RoasCard
          faturamentoTotal={custosData?.faturamento_total ?? 0}
          totalSpend={totalSpend}
          isLoading={isLoading}
        />
        <FaturamentoCard
          faturamento={custosData?.faturamento_total ?? 0}
          metaGlobal={custosData?.meta_global ?? 0}
          isLoading={isLoadingCustos}
        />
        <FaturamentoLiquidoCard
          faturamentoLiquido={custosData?.faturamento_liquido ?? 0}
          faturamentoTotal={custosData?.faturamento_total ?? 0}
          metaGlobal={custosData?.meta_global ?? 0}
          isLoading={isLoadingCustos}
        />
        <TicketMedioCard
          faturamentoBlack={custosData?.ticket_fat_black ?? 0}
          wonCountBlack={custosData?.ticket_count_black ?? 0}
          faturamentoXp={custosData?.ticket_fat_xp ?? 0}
          wonCountXp={custosData?.ticket_count_xp ?? 0}
          faturamentoTotal={custosData?.ticket_fat_total ?? 0}
          wonCountTotal={custosData?.ticket_count_total ?? 0}
          isLoading={isLoadingCustos}
        />
      </div>

      <LeadsCampanhaChart dateRange={dateRange} />
    </>
  );

  return (
    <ComercialPageLayout
      title="Funil Comercial"
      filtersContent={filtersContent}
      dashboardContent={dashboardContent}
      analyticsContent={<div className="text-muted-foreground text-sm">Em breve</div>}
      comparacaoContent={
        <ComparacaoPaineis
          panelFilters={filtersContent}
          availableMetrics={FUNIL_METRICS}
        />
      }
    />
  );
};

export default ComercialFunil;
