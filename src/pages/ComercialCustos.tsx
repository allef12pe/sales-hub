import ComercialPageLayout from "@/components/comercial/ComercialPageLayout";
import KpiCard from "@/components/comercial/KpiCard";
import { Card, CardContent } from "@/components/ui/card";

const KPIS = [
  { title: "Custo Total", value: "R$ 128k", subtitle: "vs. R$ 115k anterior", change: "+11%", changeType: "negative" as const, borderColor: "border-t-accent" },
  { title: "CAC", value: "R$ 320", subtitle: "Custo por aquisição", change: "-8%", changeType: "positive" as const, borderColor: "border-t-primary" },
  { title: "CPL", value: "R$ 18,50", subtitle: "Custo por lead", change: "+2%", changeType: "negative" as const, borderColor: "border-t-blue-500" },
  { title: "ROI Marketing", value: "3,2x", subtitle: "Retorno sobre invest.", change: "+0,4x", changeType: "positive" as const, borderColor: "border-t-green-500" },
  { title: "Budget Restante", value: "R$ 42k", subtitle: "32% do orçamento", change: "No prazo", changeType: "positive" as const, borderColor: "border-t-purple-500" },
];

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
      title="Métricas de Custos"
      dashboardContent={dashboardContent}
      analyticsContent={<Placeholder />}
      comparacaoContent={<Placeholder />}
    />
  );
};

export default ComercialCustos;
