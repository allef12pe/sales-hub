import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import ReunioesAgendadasCard from "@/components/atendimento/ReunioesAgendadasCard";
import TempoMedioAgendamentoCard from "@/components/atendimento/TempoMedioAgendamentoCard";
import TaxaRaCard from "@/components/atendimento/TaxaRaCard";
import TaxaContatoCard from "@/components/atendimento/TaxaContatoCard";
import TaxasConversaoChart from "@/components/atendimento/TaxasConversaoChart";
import EfetividadeContatoChart from "@/components/atendimento/EfetividadeContatoChart";
import TaxaNoShowCard from "@/components/atendimento/TaxaNoShowCard";
import TaxaRrCard from "@/components/atendimento/TaxaRrCard";
import TempoPrimeiroContatoChart from "@/components/atendimento/TempoPrimeiroContatoChart";
import TaxaBantsChart from "@/components/atendimento/TaxaBantsChart";
import AnalyticsAtendimento from "@/components/atendimento/AnalyticsAtendimento";
import ComparacaoPaineis from "@/components/comercial/ComparacaoPaineis";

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

      {/* Row 4: Taxa de BANTs */}
      <TaxaBantsChart />

    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Atendimento"
      dashboardContent={dashboardContent}
      analyticsContent={<AnalyticsAtendimento />}
      comparacaoContent={<ComparacaoPaineis />}
    />
  );
};

export default ComercialAtendimento;
