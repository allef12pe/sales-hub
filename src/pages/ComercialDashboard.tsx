import { useLocation } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import ComercialFilters from "@/components/comercial/ComercialFilters";
import KpiCard from "@/components/comercial/KpiCard";
import FunnelChart from "@/components/comercial/FunnelChart";
import ClassificationMatrix from "@/components/comercial/ClassificationMatrix";
import VolumeChart from "@/components/comercial/VolumeChart";
import SeasonalityHeatmap from "@/components/comercial/SeasonalityHeatmap";
import TopCampaigns from "@/components/comercial/TopCampaigns";
import RevenueDonut from "@/components/comercial/RevenueDonut";

const PAGE_MAP: Record<string, string> = {
  leads: "Métricas de Leads",
  custos: "Métricas de Custos",
  atendimento: "Métricas de Atendimento",
};

const MOCK_KPIS: Record<string, Array<{ title: string; value: string; subtitle: string; change: string; changeType: "positive" | "negative"; borderColor: string }>> = {
  leads: [
    { title: "Leads no Período", value: "12.482", subtitle: "vs. 10.230 anterior", change: "+22%", changeType: "positive", borderColor: "border-t-primary" },
    { title: "Taxa de Sucesso", value: "18,4%", subtitle: "Meta: 20%", change: "+2,1pp", changeType: "positive", borderColor: "border-t-green-500" },
    { title: "Taxa SQL", value: "32,1%", subtitle: "Qualificados / Total", change: "+5%", changeType: "positive", borderColor: "border-t-blue-500" },
    { title: "Receita Média", value: "R$ 45k", subtitle: "Por lead convertido", change: "-3%", changeType: "negative", borderColor: "border-t-purple-500" },
    { title: "Taxa de Descarte", value: "24,8%", subtitle: "Leads descartados", change: "-1,2pp", changeType: "positive", borderColor: "border-t-accent" },
  ],
  custos: [
    { title: "Custo Total", value: "R$ 128k", subtitle: "vs. R$ 115k anterior", change: "+11%", changeType: "negative", borderColor: "border-t-accent" },
    { title: "CAC", value: "R$ 320", subtitle: "Custo por aquisição", change: "-8%", changeType: "positive", borderColor: "border-t-primary" },
    { title: "CPL", value: "R$ 18,50", subtitle: "Custo por lead", change: "+2%", changeType: "negative", borderColor: "border-t-blue-500" },
    { title: "ROI Marketing", value: "3,2x", subtitle: "Retorno sobre invest.", change: "+0,4x", changeType: "positive", borderColor: "border-t-green-500" },
    { title: "Budget Restante", value: "R$ 42k", subtitle: "32% do orçamento", change: "No prazo", changeType: "positive", borderColor: "border-t-purple-500" },
  ],
  atendimento: [
    { title: "Reuniões Realizadas", value: "847", subtitle: "vs. 720 anterior", change: "+17%", changeType: "positive", borderColor: "border-t-primary" },
    { title: "Tempo Médio", value: "28min", subtitle: "Duração média", change: "-3min", changeType: "positive", borderColor: "border-t-green-500" },
    { title: "Taxa No-Show", value: "12,3%", subtitle: "Faltas confirmadas", change: "-2pp", changeType: "positive", borderColor: "border-t-accent" },
    { title: "NPS Atendimento", value: "8,7", subtitle: "Satisfação cliente", change: "+0,3", changeType: "positive", borderColor: "border-t-blue-500" },
    { title: "Conversão Reunião", value: "41%", subtitle: "Reunião → Proposta", change: "+5%", changeType: "positive", borderColor: "border-t-purple-500" },
  ],
};

const ComercialDashboard = () => {
  const location = useLocation();
  const segment = location.pathname.split("/").pop() || "leads";
  const pageTitle = PAGE_MAP[segment] || "Métricas de Leads";
  const kpis = MOCK_KPIS[segment] || MOCK_KPIS.leads;

  return (
    <div className="space-y-6">
      <Tabs defaultValue="dashboards" className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-0">
          <h1 className="text-lg font-semibold text-foreground tracking-tight pb-3">
            {pageTitle}
          </h1>
          <TabsList className="bg-transparent h-auto p-0 gap-6">
            {[
              { value: "dashboards", label: "Dashboards" },
              { value: "analytics", label: "Analytics" },
              { value: "comparacao", label: "Comparação" },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="bg-transparent px-0 pb-3 rounded-none shadow-none text-sm text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="dashboards" className="space-y-6">
          <ComercialFilters />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {kpis.map((kpi) => (
              <KpiCard key={kpi.title} {...kpi} />
            ))}
          </div>

          {/* Performance & Classification */}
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

          {/* Volume & Seasonality */}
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

          {/* Top Campaigns & Revenue */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TopCampaigns />
            <RevenueDonut />
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <Card>
            <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
              Analytics — Em breve
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comparacao">
          <Card>
            <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
              Comparação — Em breve
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComercialDashboard;
