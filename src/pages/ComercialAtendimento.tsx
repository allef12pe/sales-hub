import { useState } from "react";
import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import AtendimentoFilters from "@/components/comercial/AtendimentoFilters";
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
import ComparacaoPaineis, { type ComparableMetric } from "@/components/comercial/ComparacaoPaineis";
import { Separator } from "@/components/ui/separator";

type TempoTab = "new_lead" | "criacao";

const TEMPO_TABS: { key: TempoTab; label: string }[] = [
  { key: "new_lead", label: "POR NEW LEAD" },
  { key: "criacao", label: "POR CRIAÇÃO" },
];

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-2">
    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
      {children}
    </p>
    <Separator className="bg-border/30" />
  </div>
);

const ATENDIMENTO_METRICS: ComparableMetric[] = [
  {
    key: "reunioes_agendadas", label: "Reuniões Agendadas", type: "number",
    panelAData: [{ name: "Sem 1", value: 42 }, { name: "Sem 2", value: 38 }, { name: "Sem 3", value: 45 }, { name: "Sem 4", value: 40 }],
    panelBData: [{ name: "Sem 1", value: 35 }, { name: "Sem 2", value: 32 }, { name: "Sem 3", value: 38 }, { name: "Sem 4", value: 34 }],
  },
  {
    key: "taxa_ra", label: "Taxa RA", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 65.2 }, { name: "Sem 2", value: 68.1 }, { name: "Sem 3", value: 63.5 }, { name: "Sem 4", value: 66.8 }],
    panelBData: [{ name: "Sem 1", value: 58.4 }, { name: "Sem 2", value: 61.2 }, { name: "Sem 3", value: 57.9 }, { name: "Sem 4", value: 60.1 }],
  },
  {
    key: "taxa_contato", label: "Taxa de Contato", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 78.5 }, { name: "Sem 2", value: 76.2 }, { name: "Sem 3", value: 80.1 }, { name: "Sem 4", value: 77.8 }],
    panelBData: [{ name: "Sem 1", value: 72.3 }, { name: "Sem 2", value: 70.8 }, { name: "Sem 3", value: 74.5 }, { name: "Sem 4", value: 71.9 }],
  },
  {
    key: "tempo_agendamento", label: "Tempo Médio Agendamento (h)", type: "number",
    panelAData: [{ name: "Sem 1", value: 4.2 }, { name: "Sem 2", value: 3.8 }, { name: "Sem 3", value: 4.5 }, { name: "Sem 4", value: 4.0 }],
    panelBData: [{ name: "Sem 1", value: 5.1 }, { name: "Sem 2", value: 4.9 }, { name: "Sem 3", value: 5.4 }, { name: "Sem 4", value: 5.0 }],
  },
  {
    key: "tempo_fechamento", label: "Tempo Médio Fechamento (dias)", type: "number",
    panelAData: [{ name: "Sem 1", value: 12 }, { name: "Sem 2", value: 14 }, { name: "Sem 3", value: 11 }, { name: "Sem 4", value: 13 }],
    panelBData: [{ name: "Sem 1", value: 16 }, { name: "Sem 2", value: 18 }, { name: "Sem 3", value: 15 }, { name: "Sem 4", value: 17 }],
  },
  {
    key: "taxa_noshow", label: "Taxa No-Show", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 12.3 }, { name: "Sem 2", value: 14.1 }, { name: "Sem 3", value: 11.8 }, { name: "Sem 4", value: 13.5 }],
    panelBData: [{ name: "Sem 1", value: 18.2 }, { name: "Sem 2", value: 16.9 }, { name: "Sem 3", value: 19.4 }, { name: "Sem 4", value: 17.5 }],
  },
  {
    key: "taxa_rr", label: "Taxa RR", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 45.2 }, { name: "Sem 2", value: 48.1 }, { name: "Sem 3", value: 43.5 }, { name: "Sem 4", value: 46.8 }],
    panelBData: [{ name: "Sem 1", value: 38.4 }, { name: "Sem 2", value: 41.2 }, { name: "Sem 3", value: 37.9 }, { name: "Sem 4", value: 40.1 }],
  },
  {
    key: "taxa_bants", label: "Taxa BANTs", type: "percentage",
    panelAData: [{ name: "Sem 1", value: 55.8 }, { name: "Sem 2", value: 58.2 }, { name: "Sem 3", value: 54.1 }, { name: "Sem 4", value: 57.0 }],
    panelBData: [{ name: "Sem 1", value: 48.5 }, { name: "Sem 2", value: 51.3 }, { name: "Sem 3", value: 47.2 }, { name: "Sem 4", value: 50.0 }],
  },
];

const ComercialAtendimento = () => {
  const [tempoTab, setTempoTab] = useState<TempoTab>("new_lead");

  const dashboardContent = (
    <>
      <SectionLabel>Indicadores Gerais</SectionLabel>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ReunioesAgendadasCard />
        <TaxaRaCard />
        <TaxaContatoCard />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            TEMPO MÉDIO PARA
          </p>
          <div className="flex gap-0.5">
            {TEMPO_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setTempoTab(tab.key)}
                className={`text-[8px] font-bold px-2 py-0.5 rounded transition-colors whitespace-nowrap ${
                  tempoTab === tab.key
                    ? "bg-foreground text-background"
                    : "bg-muted/30 text-muted-foreground hover:bg-muted/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <Separator className="bg-border/30" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TempoMedioAgendamentoCard activeTab={tempoTab} />
        <TempoMedioFechamentoCard activeTab={tempoTab} />
        <TempoPrimeiroContatoChart activeTab={tempoTab} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TaxasConversaoChart />
        </div>
        <EfetividadeContatoChart />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TaxaNoShowCard />
        <TaxaRrCard />
      </div>

      <TaxaBantsChart />
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Atendimento"
      filtersContent={<AtendimentoFilters />}
      dashboardContent={dashboardContent}
      analyticsContent={<AnalyticsAtendimento />}
      comparacaoContent={<ComparacaoPaineis panelFilters={<AtendimentoFilters />} availableMetrics={ATENDIMENTO_METRICS} />}
    />
  );
};

export default ComercialAtendimento;
