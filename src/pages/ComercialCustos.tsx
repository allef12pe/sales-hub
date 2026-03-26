import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import ComparacaoPaineis from "@/components/comercial/ComparacaoPaineis";
import RoasCard from "@/components/custos/RoasCard";
import FaturamentoCard from "@/components/custos/FaturamentoCard";
import TicketMedioCard from "@/components/custos/TicketMedioCard";
import CustoCampanhaChart from "@/components/custos/CustoCampanhaChart";
import CustoLeadsQualChart from "@/components/custos/CustoLeadsQualChart";
import CustoRaRrWonChart from "@/components/custos/CustoRaRrWonChart";
import LeadsCampanhaChart from "@/components/custos/LeadsCampanhaChart";
import AnalyticsCustos from "@/components/custos/AnalyticsCustos";

const Placeholder = () => (
  <Card>
    <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
      Em breve
    </CardContent>
  </Card>
);

const ComercialCustos = () => {
  const dashboardContent = (
    <>
      {/* Row 1: 3 metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RoasCard />
        <FaturamentoCard />
        <TicketMedioCard />
      </div>

      {/* Row 2: Campaign cost over time + Cost per qualified leads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CustoCampanhaChart />
        <CustoLeadsQualChart />
      </div>

      {/* Row 3: RA/RR/WON + Leads por Campanha */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CustoRaRrWonChart />
        <LeadsCampanhaChart />
      </div>
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Custos"
      dashboardContent={dashboardContent}
      analyticsContent={<AnalyticsCustos />}
      comparacaoContent={<Placeholder />}
    />
  );
};

export default ComercialCustos;
