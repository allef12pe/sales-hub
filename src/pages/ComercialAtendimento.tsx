import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import KpiCard from "@/components/comercial/KpiCard";
import { Card, CardContent } from "@/components/ui/card";

const KPIS = [
  { title: "Reuniões Realizadas", value: "847", subtitle: "vs. 720 anterior", change: "+17%", changeType: "positive" as const, borderColor: "border-t-primary" },
  { title: "Tempo Médio", value: "28min", subtitle: "Duração média", change: "-3min", changeType: "positive" as const, borderColor: "border-t-green-500" },
  { title: "Taxa No-Show", value: "12,3%", subtitle: "Faltas confirmadas", change: "-2pp", changeType: "positive" as const, borderColor: "border-t-accent" },
  { title: "NPS Atendimento", value: "8,7", subtitle: "Satisfação cliente", change: "+0,3", changeType: "positive" as const, borderColor: "border-t-blue-500" },
  { title: "Conversão Reunião", value: "41%", subtitle: "Reunião → Proposta", change: "+5%", changeType: "positive" as const, borderColor: "border-t-purple-500" },
];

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {KPIS.map((kpi) => (
          <KpiCard key={kpi.title} {...kpi} />
        ))}
      </div>
      <Placeholder />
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
