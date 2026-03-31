import { useState } from "react";
import { subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import AtendimentoFilters from "@/components/comercial/AtendimentoFilters";
import { useUsuarios } from "@/hooks/useUsuarios";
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
import { useAtendimentoDashboard } from "@/hooks/useAtendimentoDashboard";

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
  const [activeTab, setActiveTab] = useState("metricas");
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });
  const [selectedSdrIds, setSelectedSdrIds] = useState<number[]>([]);

  const { data: sdrs = [] } = useUsuarios("SDR");

  const sdrNutshellIds =
    selectedSdrIds.length > 0
      ? sdrs
          .filter((s) => selectedSdrIds.includes(s.id))
          .map((s) => s.nutshellId)
          .filter((id): id is number => id != null)
      : null;

  const { data, isLoading, reunioesRows, contatoRows, isLoadingAnalytics, analyticsError } =
    useAtendimentoDashboard(dateRange, sdrNutshellIds, activeTab === "analytics");

  const clearFilters = () => {
    setDateRange({ from: subDays(new Date(), 30), to: new Date() });
    setSelectedSdrIds([]);
  };

  const filtersEl = (
    <AtendimentoFilters
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      sdrs={sdrs}
      selectedSdrIds={selectedSdrIds}
      onSdrChange={setSelectedSdrIds}
      onClearAll={clearFilters}
    />
  );

  const dashboardContent = (
    <>
      <SectionLabel>Indicadores Gerais</SectionLabel>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ReunioesAgendadasCard value={data?.ra_total} isLoading={isLoading} />
        <TaxaRaCard leadsTotal={data?.leads_total} bantTotal={data?.bant_total} raTotal={data?.ra_total} isLoading={isLoading} />
        <TaxaContatoCard leadsTotal={data?.leads_total} bantTotal={data?.bant_total} isLoading={isLoading} />
      </div>

      <SectionLabel>Tempo Médio</SectionLabel>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TempoMedioAgendamentoCard avgDays={data?.avg_lead_to_ra_days} isLoading={isLoading} />
        <TempoMedioFechamentoCard avgDays={data?.avg_lead_to_won_days} isLoading={isLoading} />
        <TempoPrimeiroContatoChart avgDays={data?.avg_lead_to_bant_days} isLoading={isLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TaxasConversaoChart
            leadsTotal={data?.leads_total}
            raTotal={data?.ra_total}
            noshowTotal={data?.noshow_total}
            rrTotal={data?.rr_total}
            isLoading={isLoading}
          />
        </div>
        <EfetividadeContatoChart leadsTotal={data?.leads_total} bantTotal={data?.bant_total} isLoading={isLoading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TaxaNoShowCard raTotal={data?.ra_total} noshowTotal={data?.noshow_total} isLoading={isLoading} />
        <TaxaRrCard raTotal={data?.ra_total} rrTotal={data?.rr_total} isLoading={isLoading} />
      </div>

      <TaxaBantsChart bantComRa={data?.bant_com_ra} bantSemRa={data?.bant_sem_ra} isLoading={isLoading} />
    </>
  );

  return (
    <ComercialPageLayout
      title="Métricas de Atendimento"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      filtersContent={filtersEl}
      dashboardContent={dashboardContent}
      analyticsContent={
        <AnalyticsAtendimento
          reunioesRows={reunioesRows}
          contatoRows={contatoRows}
          isLoading={isLoadingAnalytics}
          error={analyticsError}
        />
      }
      comparacaoContent={<ComparacaoPaineis panelFilters={filtersEl} availableMetrics={ATENDIMENTO_METRICS} />}
    />
  );
};

export default ComercialAtendimento;
