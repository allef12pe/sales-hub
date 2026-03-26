import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import KpiCard from "@/components/comercial/KpiCard";
import FunnelChart from "@/components/comercial/FunnelChart";
import ClassificationMatrix from "@/components/comercial/ClassificationMatrix";
import VolumeChart from "@/components/comercial/VolumeChart";
import SeasonalityHeatmap from "@/components/comercial/SeasonalityHeatmap";
import TopCampaigns from "@/components/comercial/TopCampaigns";
import RevenueDonut from "@/components/comercial/RevenueDonut";
import AnalyticsLeads from "@/components/comercial/AnalyticsLeads";
import ComparacaoPaineis from "@/components/comercial/ComparacaoPaineis";

const KPIS = [
  { title: "Leads no Período", value: "12.482", subtitle: "vs. 10.230 anterior", change: "+22%", changeType: "positive" as const, borderColor: "border-t-primary" },
  { title: "Taxa de Sucesso", value: "18,4%", subtitle: "Meta: 20%", change: "+2,1pp", changeType: "positive" as const, borderColor: "border-t-green-500" },
  { title: "Taxa SQL", value: "32,1%", subtitle: "Qualificados / Total", change: "+5%", changeType: "positive" as const, borderColor: "border-t-blue-500" },
  { title: "Receita Média", value: "R$ 45k", subtitle: "Por lead convertido", change: "-3%", changeType: "negative" as const, borderColor: "border-t-purple-500" },
  { title: "Taxa de Descarte", value: "24,8%", subtitle: "Leads descartados", change: "-1,2pp", changeType: "positive" as const, borderColor: "border-t-accent" },
];

const ComercialLeads = () => {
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
            <FunnelChart />
          </div>
          <div className="lg:col-span-2">
            <ClassificationMatrix />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-sm bg-primary" />
          <h2 className="text-sm font-semibold text-foreground">Volume & Seasonality</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <VolumeChart />
          <SeasonalityHeatmap />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopCampaigns />
        <RevenueDonut />
      </div>
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Leads"
      dashboardContent={dashboardContent}
      analyticsContent={<AnalyticsLeads />}
      comparacaoContent={
        <Card>
          <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
            Comparação — Em breve
          </CardContent>
        </Card>
      }
    />
  );
};

export default ComercialLeads;
