import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import { Card, CardContent } from "@/components/ui/card";
import ReunioesAgendadasCard from "@/components/atendimento/ReunioesAgendadasCard";
import TempoMedioAgendamentoCard from "@/components/atendimento/TempoMedioAgendamentoCard";
import TaxaRaCard from "@/components/atendimento/TaxaRaCard";
import TaxaContatoCard from "@/components/atendimento/TaxaContatoCard";
import TaxasConversaoChart from "@/components/atendimento/TaxasConversaoChart";
import EfetividadeContatoChart from "@/components/atendimento/EfetividadeContatoChart";
import TaxaNoShowCard from "@/components/atendimento/TaxaNoShowCard";
import TaxaRrCard from "@/components/atendimento/TaxaRrCard";
import TempoPrimeiroContatoChart from "@/components/atendimento/TempoPrimeiroContatoChart";
import QuantidadeFlagsList from "@/components/atendimento/QuantidadeFlagsList";

const Placeholder = () => (
  <Card>
    <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
      Em breve
    </CardContent>
  </Card>
);

const ComercialAtendimento = () => {
  const dashboardContent = (
    <>
      {/* Row 1: 4 KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <ReunioesAgendadasCard />
        <TempoMedioAgendamentoCard />
        <TaxaRaCard />
        <TaxaContatoCard />
      </div>

      {/* Row 2: Taxas de Conversão + Efetividade de Contato */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TaxasConversaoChart />
        </div>
        <EfetividadeContatoChart />
      </div>

      {/* Row 3: No-Show + RR + Tempo Primeiro Contato */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TaxaNoShowCard />
        <TaxaRrCard />
        <TempoPrimeiroContatoChart />
      </div>

      {/* Row 4: Flags */}
      <QuantidadeFlagsList />
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Atendimento"
      dashboardContent={dashboardContent}
      analyticsContent={<Placeholder />}
      comparacaoContent={<Placeholder />}
    />
  );
};

export default ComercialAtendimento;
