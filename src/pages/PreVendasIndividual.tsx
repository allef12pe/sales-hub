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
    analytics: {
      conversion: { rate: 72.1, trend: "+15%", convertidos: 144, naoConvertidos: 56 },
      volumes: { ra: 27, rr: 18, assistencia: 20, noShow: 4 },
      time: { avgScheduling: "1.2h", avgSchedulingSub: "-20m vs avg", avgClosing: "3.8d", avgClosingSub: "-0.4d vs avg", avgFirstContact: "6m", avgFirstContactSub: "Elite Speed" },
      effectiveness: 85,
      costs: { assistencia: 38.0, ra: 105.0, rr: 142.0, noShow: 10.5 },
      roi: { totalROI: 14.2, pipeline: 52000, retornoAssistencia: 920, retornoRA: 2800, retornoRR: 5600, retornoNoShow: 0 },
    },
  },
  {
    id: "2",
    name: "Beatriz Lindus",
    role: "SDR Team",
    team: "Lindus",
    metrics: { ra: { value: 19, total: 25 }, rr: { value: 15, total: 20 }, assistencia: { value: 11, total: 18 }, faturamentoTotal: 98200 },
    analytics: {
      conversion: { rate: 58.0, trend: "+8%", convertidos: 116, naoConvertidos: 84 },
      volumes: { ra: 19, rr: 15, assistencia: 11, noShow: 6 },
      time: { avgScheduling: "1.6h", avgSchedulingSub: "-5m vs avg", avgClosing: "4.5d", avgClosingSub: "Stable", avgFirstContact: "10m", avgFirstContactSub: "Good" },
      effectiveness: 76,
      costs: { assistencia: 45.0, ra: 125.0, rr: 160.0, noShow: 14.0 },
      roi: { totalROI: 10.8, pipeline: 42000, retornoAssistencia: 780, retornoRA: 2200, retornoRR: 4800, retornoNoShow: 0 },
    },
  },
  {
    id: "3",
    name: "Roberto Ferreira",
    role: "SDR Team",
    team: "Biancos",
    metrics: { ra: { value: 25, total: 25 }, rr: { value: 20, total: 20 }, assistencia: { value: 18, total: 18 }, faturamentoTotal: 64100 },
    analytics: {
      conversion: { rate: 68.5, trend: "+12%", convertidos: 137, naoConvertidos: 63 },
      volumes: { ra: 25, rr: 20, assistencia: 18, noShow: 2 },
      time: { avgScheduling: "1.3h", avgSchedulingSub: "-18m vs avg", avgClosing: "4.0d", avgClosingSub: "-0.2d vs avg", avgFirstContact: "7m", avgFirstContactSub: "Elite Speed" },
      effectiveness: 88,
      costs: { assistencia: 35.0, ra: 98.0, rr: 130.0, noShow: 8.0 },
      roi: { totalROI: 15.1, pipeline: 55000, retornoAssistencia: 1000, retornoRA: 3000, retornoRR: 6000, retornoNoShow: 0 },
    },
  },
  {
    id: "4",
    name: "Julia Mendes",
    role: "SDR Junior",
    team: "Lindus",
    metrics: { ra: { value: 12, total: 25 }, rr: { value: 10, total: 20 }, assistencia: { value: 7, total: 18 }, faturamentoTotal: 41300 },
    analytics: {
      conversion: { rate: 42.0, trend: "+3%", convertidos: 84, naoConvertidos: 116 },
      volumes: { ra: 12, rr: 10, assistencia: 7, noShow: 8 },
      time: { avgScheduling: "2.1h", avgSchedulingSub: "+15m vs avg", avgClosing: "5.2d", avgClosingSub: "+0.8d vs avg", avgFirstContact: "14m", avgFirstContactSub: "Needs improvement" },
      effectiveness: 62,
      costs: { assistencia: 58.0, ra: 148.0, rr: 185.0, noShow: 18.0 },
      roi: { totalROI: 6.2, pipeline: 28000, retornoAssistencia: 520, retornoRA: 1400, retornoRR: 3200, retornoNoShow: 0 },
    },
  },
  {
    id: "5",
    name: "Gabriel Santos",
    role: "SDR Team",
    team: "Biancos",
    metrics: { ra: { value: 17, total: 25 }, rr: { value: 14, total: 20 }, assistencia: { value: 10, total: 18 }, faturamentoTotal: 78900 },
    analytics: {
      conversion: { rate: 55.0, trend: "+7%", convertidos: 110, naoConvertidos: 90 },
      volumes: { ra: 17, rr: 14, assistencia: 10, noShow: 5 },
      time: { avgScheduling: "1.5h", avgSchedulingSub: "-10m vs avg", avgClosing: "4.4d", avgClosingSub: "Stable", avgFirstContact: "9m", avgFirstContactSub: "Good" },
      effectiveness: 74,
      costs: { assistencia: 44.0, ra: 120.0, rr: 155.0, noShow: 13.0 },
      roi: { totalROI: 9.5, pipeline: 38000, retornoAssistencia: 700, retornoRA: 2000, retornoRR: 4400, retornoNoShow: 0 },
    },
  },
  {
    id: "6",
    name: "Camila Rocha",
    role: "SDR Junior",
    team: "Lindus",
    metrics: { ra: { value: 10, total: 25 }, rr: { value: 8, total: 20 }, assistencia: { value: 5, total: 18 }, faturamentoTotal: 32600 },
    analytics: {
      conversion: { rate: 36.0, trend: "+1%", convertidos: 72, naoConvertidos: 128 },
      volumes: { ra: 10, rr: 8, assistencia: 5, noShow: 10 },
      time: { avgScheduling: "2.4h", avgSchedulingSub: "+25m vs avg", avgClosing: "5.8d", avgClosingSub: "+1.2d vs avg", avgFirstContact: "18m", avgFirstContactSub: "Needs improvement" },
      effectiveness: 55,
      costs: { assistencia: 65.0, ra: 165.0, rr: 210.0, noShow: 22.0 },
      roi: { totalROI: 4.8, pipeline: 22000, retornoAssistencia: 400, retornoRA: 1100, retornoRR: 2600, retornoNoShow: 0 },
    },
  },
];

const PreVendasIndividual = () => (
  <IndividualMetricsPage
    title="Pré-Vendas — Individual"
    showTeamFilters
    teams={["Biancos", "Lindus"]}
    mockPeople={mockSDRs}
    searchPlaceholder="Nome SDR..."
    analyticsRenderer={(people) => <SdrAnalyticsDashboard selectedPeople={people} />}
  />
);

export default PreVendasIndividual;
