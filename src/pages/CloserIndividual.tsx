import IndividualListPage, { Person } from "@/components/individual/IndividualListPage";

const mockPeople: Person[] = [
  { id: "1", name: "Carlos Silva", role: "Closer Senior", roleLevel: "senior" },
  { id: "2", name: "Ana Costa", role: "Closer Pleno", roleLevel: "pleno" },
  { id: "3", name: "Pedro Santos", role: "Closer Junior", roleLevel: "junior" },
  { id: "4", name: "Maria Oliveira", role: "Closer Pleno", roleLevel: "pleno" },
];

const CloserIndividual = () => (
  <IndividualListPage
    title="Métricas individuais"
    accentColor="bg-primary"
    people={mockPeople}
    basePath="/comercial/closer/individual"
  />
);

export default CloserIndividual;
