import IndividualListPage, { Person } from "@/components/individual/IndividualListPage";
import { useUsuarios } from "@/hooks/useUsuarios";

const PreVendasIndividual = () => {
  const { data: usuarios, isLoading } = useUsuarios("SDR");

  const people: Person[] = (usuarios || []).map((u) => ({
    id: String(u.id),
    name: u.nome,
    role: "SDR Team",
    roleLevel: "team" as const,
    avatarUrl: u.photoUrl || undefined,
  }));

  return (
    <IndividualListPage
      title="Métricas individuais"
      accentColor="bg-yellow-500"
      people={people}
      basePath="/comercial/prevendas/individual"
      loading={isLoading}
    />
  );
};

export default PreVendasIndividual;
