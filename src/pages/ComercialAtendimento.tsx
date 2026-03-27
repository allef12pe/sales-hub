import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import ReunioesAgendadasCard from "@/components/atendimento/ReunioesAgendadasCard";
import TempoMedioAgendamentoCard from "@/components/atendimento/TempoMedioAgendamentoCard";
import TempoMedioFechamentoCard from "@/components/atendimento/TempoMedioFechamentoCard";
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
import { Separator } from "@/components/ui/separator";

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-2">
    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
      {children}
    </p>
    <Separator className="bg-border/30" />
  </div>
);

const ComercialAtendimento = () => {
  const dashboardContent = (
    <>
      {/* Seção: Indicadores Gerais */}
      <SectionLabel>Indicadores Gerais</SectionLabel>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ReunioesAgendadasCard />
        <TaxaRaCard />
        <TaxaContatoCard />
      </div>

      {/* Seção: Tempo Médio */}
      <SectionLabel>Tempo Médio</SectionLabel>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TempoMedioAgendamentoCard />
        <TempoMedioFechamentoCard />
        <TempoPrimeiroContatoChart />
      </div>

      {/* Row: Taxas de Conversão + Efetividade de Contato */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TaxasConversaoChart />
        </div>
        <EfetividadeContatoChart />
      </div>

      {/* Row: No-Show + RR */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TaxaNoShowCard />
        <TaxaRrCard />
      </div>

      {/* Row: Taxa de BANTs */}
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
