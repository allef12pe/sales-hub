import IndividualMetricsPage from "@/components/individual/IndividualMetricsPage";
import SdrAnalyticsDashboard from "@/components/individual/SdrAnalyticsDashboard";
import type { PersonData } from "@/components/individual/PersonCard";

const mockSDRs: PersonData[] = [
  {
    id: "1",
    name: "Lucas Almeida",
    role: "SDR Elite",
    team: "Biancos",
    metrics: { ra: { value: 27, total: 25 }, rr: { value: 18, total: 20 }, assistencia: { value: 20, total: 18 }, faturamentoTotal: 142500 },
  },
  {
    id: "2",
    name: "Beatriz Lindus",
    role: "SDR Team",
    team: "Lindus",
    metrics: { ra: { value: 19, total: 25 }, rr: { value: 15, total: 20 }, assistencia: { value: 11, total: 18 }, faturamentoTotal: 98200 },
  },
  {
    id: "3",
    name: "Roberto Ferreira",
    role: "SDR Team",
    team: "Biancos",
    metrics: { ra: { value: 25, total: 25 }, rr: { value: 20, total: 20 }, assistencia: { value: 18, total: 18 }, faturamentoTotal: 64100 },
  },
  {
    id: "4",
    name: "Julia Mendes",
    role: "SDR Junior",
    team: "Lindus",
    metrics: { ra: { value: 12, total: 25 }, rr: { value: 10, total: 20 }, assistencia: { value: 7, total: 18 }, faturamentoTotal: 41300 },
  },
  {
    id: "5",
    name: "Gabriel Santos",
    role: "SDR Team",
    team: "Biancos",
    metrics: { ra: { value: 17, total: 25 }, rr: { value: 14, total: 20 }, assistencia: { value: 10, total: 18 }, faturamentoTotal: 78900 },
  },
  {
    id: "6",
    name: "Camila Rocha",
    role: "SDR Junior",
    team: "Lindus",
    metrics: { ra: { value: 10, total: 25 }, rr: { value: 8, total: 20 }, assistencia: { value: 5, total: 18 }, faturamentoTotal: 32600 },
  },
];

const PreVendasIndividual = () => (
  <IndividualMetricsPage
    title="Pré-Vendas — Individual"
    showTeamFilters
    teams={["Biancos", "Lindus"]}
    mockPeople={mockSDRs}
    searchPlaceholder="Nome SDR..."
    analyticsContent={<SdrAnalyticsDashboard />}
  />
);

export default PreVendasIndividual;
