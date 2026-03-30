import IndividualListPage, { Person } from "@/components/individual/IndividualListPage";

const mockPeople: Person[] = [
  { id: "1", name: "Lucas Almeida", role: "SDR Elite", roleLevel: "elite" },
  { id: "2", name: "Bia Lindus", role: "SDR Team", roleLevel: "team" },
  { id: "3", name: "Roberto Biancos", role: "SDR Team", roleLevel: "team" },
  { id: "4", name: "Julia M.", role: "SDR Junior", roleLevel: "junior" },
];

const PreVendasIndividual = () => (
  <IndividualListPage
    title="Métricas individuais"
    accentColor="bg-yellow-500"
    people={mockPeople}
    basePath="/comercial/prevendas/individual"
  />
);

export default PreVendasIndividual;
