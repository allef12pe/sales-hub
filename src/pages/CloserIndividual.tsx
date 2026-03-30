import IndividualMetricsPage from "@/components/individual/IndividualMetricsPage";
import type { PersonData } from "@/components/individual/PersonCard";

const mockClosers: PersonData[] = [
  {
    id: "1",
    name: "Carlos Silva",
    role: "Closer Senior",
    metrics: { ra: { value: 20, total: 25 }, rr: { value: 17, total: 20 }, assistencia: { value: 13, total: 18 }, faturamentoTotal: 185000 },
  },
  {
    id: "2",
    name: "Ana Costa",
    role: "Closer Pleno",
    metrics: { ra: { value: 16, total: 25 }, rr: { value: 13, total: 20 }, assistencia: { value: 10, total: 18 }, faturamentoTotal: 112400 },
  },
  {
    id: "3",
    name: "Pedro Santos",
    role: "Closer Junior",
    metrics: { ra: { value: 11, total: 25 }, rr: { value: 9, total: 20 }, assistencia: { value: 6, total: 18 }, faturamentoTotal: 54800 },
  },
  {
    id: "4",
    name: "Maria Oliveira",
    role: "Closer Pleno",
    metrics: { ra: { value: 18, total: 25 }, rr: { value: 15, total: 20 }, assistencia: { value: 11, total: 18 }, faturamentoTotal: 136200 },
  },
];

const CloserIndividual = () => (
  <IndividualMetricsPage
    title="Closers — Individual"
    showTeamFilters={false}
    mockPeople={mockClosers}
    searchPlaceholder="Nome Closer..."
  />
);

export default CloserIndividual;
