import { useState } from "react";
import { DateRange } from "react-day-picker";
import { subDays } from "date-fns";
import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import LeadsFilters from "@/components/comercial/LeadsFilters";
import KpiCard from "@/components/comercial/KpiCard";
import FunnelChart from "@/components/comercial/FunnelChart";
import ClassificationMatrix from "@/components/comercial/ClassificationMatrix";
import VolumeChart from "@/components/comercial/VolumeChart";
import SeasonalityHeatmap from "@/components/comercial/SeasonalityHeatmap";
import TopCampaigns from "@/components/comercial/TopCampaigns";
import RevenueDonut from "@/components/comercial/RevenueDonut";
import AnalyticsLeads from "@/components/comercial/AnalyticsLeads";
import ComparacaoPaineis, { type ComparableMetric } from "@/components/comercial/ComparacaoPaineis";
import { useLeadsDashboard } from "@/hooks/useLeadsDashboard";

const LEADS_METRICS: ComparableMetric[] = [
  {
    key: "leads_periodo", label: "Leads no Período", type: "number",
    panelAData: [{ name: "Sem 1", value: 3200 }, { name: "Sem 2", value: 2800 }, { name: "Sem 3", value: 3500 }, { name: "Sem 4", value: 2982 }],
    panelBData: [{ name: "Sem 1", value: 2600 }, { name: "Sem 2", value: 2900 }, { name: "Sem 3", value: 2400 }, { name: "Sem 4", value: 2330 }],
  },
  {
    key: "taxa_sucesso", label: "Taxa de Sucesso", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 18.2 }, { name: "Sem 2", value: 19.1 }, { name: "Sem 3", value: 17.8 }, { name: "Sem 4", value: 18.9 }],
    panelBData: [{ name: "Sem 1", value: 15.4 }, { name: "Sem 2", value: 16.2 }, { name: "Sem 3", value: 14.9 }, { name: "Sem 4", value: 16.8 }],
  },
  {
    key: "taxa_sql", label: "Taxa SQL", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 32.5 }, { name: "Sem 2", value: 31.8 }, { name: "Sem 3", value: 33.2 }, { name: "Sem 4", value: 30.9 }],
    panelBData: [{ name: "Sem 1", value: 28.1 }, { name: "Sem 2", value: 29.4 }, { name: "Sem 3", value: 27.6 }, { name: "Sem 4", value: 30.1 }],
  },
  {
    key: "receita_media", label: "Receita Média", type: "currency",
    panelAData: [{ name: "Sem 1", value: 45000 }, { name: "Sem 2", value: 42000 }, { name: "Sem 3", value: 48000 }, { name: "Sem 4", value: 44000 }],
    panelBData: [{ name: "Sem 1", value: 38000 }, { name: "Sem 2", value: 41000 }, { name: "Sem 3", value: 39000 }, { name: "Sem 4", value: 40000 }],
  },
  {
    key: "taxa_descarte", label: "Taxa de Descarte", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 24.1 }, { name: "Sem 2", value: 25.3 }, { name: "Sem 3", value: 23.8 }, { name: "Sem 4", value: 25.0 }],
    panelBData: [{ name: "Sem 1", value: 28.5 }, { name: "Sem 2", value: 27.1 }, { name: "Sem 3", value: 29.4 }, { name: "Sem 4", value: 26.8 }],
  },
  {
    key: "mql1", label: "MQL1", type: "number",
    panelAData: [{ name: "Sem 1", value: 1800 }, { name: "Sem 2", value: 1650 }, { name: "Sem 3", value: 1920 }, { name: "Sem 4", value: 1780 }],
    panelBData: [{ name: "Sem 1", value: 1500 }, { name: "Sem 2", value: 1400 }, { name: "Sem 3", value: 1620 }, { name: "Sem 4", value: 1550 }],
  },
  {
    key: "mql2", label: "MQL2", type: "number",
    panelAData: [{ name: "Sem 1", value: 950 }, { name: "Sem 2", value: 880 }, { name: "Sem 3", value: 1020 }, { name: "Sem 4", value: 910 }],
    panelBData: [{ name: "Sem 1", value: 780 }, { name: "Sem 2", value: 820 }, { name: "Sem 3", value: 750 }, { name: "Sem 4", value: 800 }],
  },
  {
    key: "mql3", label: "MQL3", type: "number",
    panelAData: [{ name: "Sem 1", value: 420 }, { name: "Sem 2", value: 380 }, { name: "Sem 3", value: 460 }, { name: "Sem 4", value: 400 }],
    panelBData: [{ name: "Sem 1", value: 350 }, { name: "Sem 2", value: 320 }, { name: "Sem 3", value: 390 }, { name: "Sem 4", value: 360 }],
  },
  {
    key: "classificados", label: "Classificados", type: "number",
    panelAData: [{ name: "Sem 1", value: 8575 }, { name: "Sem 2", value: 7900 }, { name: "Sem 3", value: 9100 }, { name: "Sem 4", value: 8200 }],
    panelBData: [{ name: "Sem 1", value: 7200 }, { name: "Sem 2", value: 6800 }, { name: "Sem 3", value: 7500 }, { name: "Sem 4", value: 7100 }],
  },
  {
    key: "desclassificados", label: "Desclassificados", type: "number",
    panelAData: [{ name: "Sem 1", value: 3200 }, { name: "Sem 2", value: 3500 }, { name: "Sem 3", value: 2900 }, { name: "Sem 4", value: 3100 }],
    panelBData: [{ name: "Sem 1", value: 3800 }, { name: "Sem 2", value: 4100 }, { name: "Sem 3", value: 3600 }, { name: "Sem 4", value: 3900 }],
  },
];

const ComercialLeads = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });
  const [selectedCampaign, setSelectedCampaign] = useState<string | undefined>();
  const [selectedSource, setSelectedSource] = useState<string | undefined>();

  const { summary, byDate, byHour, byFaturamento, topCampaigns, topSources, campaignClassified, faturamentoByDate, funnel, distinctCampaigns, distinctSources, isLoading } = useLeadsDashboard(
    dateRange?.from && dateRange?.to ? { from: dateRange.from, to: dateRange.to } : undefined,
    selectedCampaign,
    selectedSource,
  );

  const clearFilters = () => {
    setDateRange({ from: subDays(new Date(), 30), to: new Date() });
    setSelectedCampaign(undefined);
    setSelectedSource(undefined);
  };

  const total = summary?.total ?? 0;
  const descarte = summary?.descarte ?? 0;
  const mql1 = summary?.mql1 ?? 0;
  const mql2 = summary?.mql2 ?? 0;
  const mql3 = summary?.mql3 ?? 0;
  const descarteRate = total > 0 ? ((descarte / total) * 100).toFixed(1) : "0";
  const mqlTotal = mql1 + mql2 + mql3;
  const mqlRate = total > 0 ? ((mqlTotal / total) * 100).toFixed(1) : "0";
  const won = funnel?.won ?? 0;
  const taxaSucesso = total > 0 ? ((won / total) * 100).toFixed(1) : "0";

  const KPIS = [
    { title: "Leads no Período", value: isLoading ? "..." : total.toLocaleString("pt-BR"), subtitle: "", change: undefined, changeType: "positive" as const, borderColor: "border-t-primary" },
    { title: "Taxa de Sucesso", value: isLoading ? "..." : `${taxaSucesso}%`, subtitle: `${won.toLocaleString("pt-BR")} won`, change: undefined, changeType: "positive" as const, borderColor: "border-t-green-500" },
    { title: "Taxa de MQL", value: isLoading ? "..." : `${mqlRate}%`, subtitle: `${mqlTotal.toLocaleString("pt-BR")} leads`, change: undefined, changeType: "positive" as const, borderColor: "border-t-blue-500" },
    { title: "Taxa de Descarte", value: isLoading ? "..." : `${descarteRate}%`, subtitle: `${descarte.toLocaleString("pt-BR")} leads`, change: undefined, changeType: "positive" as const, borderColor: "border-t-accent" },
  ];

  const dashboardContent = (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {KPIS.map((kpi) => (
          <KpiCard key={kpi.title} {...kpi} />
        ))}
      </div>

      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-sm bg-primary" />
          <h2 className="text-sm font-semibold text-foreground">Performance & Classification</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3">
            <FunnelChart data={funnel} isLoading={isLoading} />
          </div>
          <div className="lg:col-span-2">
            <ClassificationMatrix
              mql1={mql1}
              mql2={mql2}
              mql3={mql3}
              total={total}
              descarte={descarte}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-sm bg-primary" />
          <h2 className="text-sm font-semibold text-foreground">Volume & Seasonality</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <VolumeChart byDate={byDate} isLoading={isLoading} />
          <SeasonalityHeatmap byDate={byDate} byHour={byHour} isLoading={isLoading} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopCampaigns data={topCampaigns} sourceData={topSources} isLoading={isLoading} />
        <RevenueDonut data={byFaturamento} isLoading={isLoading} />
      </div>
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Leads"
      filtersContent={
        <LeadsFilters
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          campaigns={distinctCampaigns}
          sources={distinctSources}
          selectedCampaign={selectedCampaign}
          onCampaignChange={setSelectedCampaign}
          selectedSource={selectedSource}
          onSourceChange={setSelectedSource}
          onClearAll={clearFilters}
        />
      }
      dashboardContent={dashboardContent}
      analyticsContent={<AnalyticsLeads byDate={byDate} campaignClassified={campaignClassified} faturamentoByDate={faturamentoByDate} isLoading={isLoading} />}
      comparacaoContent={<ComparacaoPaineis panelFilters={<LeadsFilters />} availableMetrics={LEADS_METRICS} />}
    />
  );
};

export default ComercialLeads;
