import { useState, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X, BarChart3 } from "lucide-react";
import PersonCard, { type PersonData } from "./PersonCard";

interface IndividualMetricsPageProps {
  title: string;
  showTeamFilters: boolean;
  teams?: string[];
  mockPeople: PersonData[];
  searchPlaceholder?: string;
  analyticsRenderer?: (selectedPeople: PersonData[]) => React.ReactNode;
}

const IndividualMetricsPage = ({
  title,
  showTeamFilters,
  teams = [],
  mockPeople,
  searchPlaceholder = "Buscar por nome...",
  analyticsRenderer,
}: IndividualMetricsPageProps) => {
  const [activeTab, setActiveTab] = useState("selecao");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("faturamento");

  const filteredPeople = useMemo(() => {
    let list = mockPeople;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(term));
    }

    list = [...list].sort((a, b) => {
      if (sortBy === "faturamento") return b.metrics.faturamentoTotal - a.metrics.faturamentoTotal;
      if (sortBy === "ra") return (b.metrics.ra.value / (b.metrics.ra.total || 1)) - (a.metrics.ra.value / (a.metrics.ra.total || 1));
      if (sortBy === "rr") return (b.metrics.rr.value / (b.metrics.rr.total || 1)) - (a.metrics.rr.value / (a.metrics.rr.total || 1));
      return 0;
    });

    return list;
  }, [mockPeople, searchTerm, sortBy]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(mockPeople.map((p) => p.id)));
  const selectByTeam = (team: string) =>
    setSelected(new Set(mockPeople.filter((p) => p.team === team).map((p) => p.id)));

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-0">
          <h1 className="text-lg font-semibold text-foreground tracking-tight pb-3">{title}</h1>
          <TabsList className="bg-transparent h-auto p-0 gap-2 md:gap-6">
            {[
              { value: "selecao", label: "Seleção" },
              { value: "analytics", label: "Analytics" },
              { value: "comparacao", label: "Comparação" },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="bg-transparent px-0 pb-3 rounded-none shadow-none text-sm text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="selecao" className="space-y-4">
          {/* Team filters + deselect */}
          <div className="flex flex-wrap gap-2">
            {showTeamFilters && (
              <>
                <Button variant="outline" size="sm" onClick={selectAll}>
                  Selecionar Todos
                </Button>
                {teams.map((team) => (
                  <Button key={team} variant="outline" size="sm" onClick={() => selectByTeam(team)}>
                    Selecionar {team}
                  </Button>
                ))}
              </>
            )}
            {selected.size > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())} className="text-muted-foreground">
                <X className="h-3 w-3 mr-1" />
                Desmarcar todos
              </Button>
            )}
          </div>

          {/* Search + Sort row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-9 pr-9"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="faturamento">Faturamento</SelectItem>
                <SelectItem value="ra">Taxa RA</SelectItem>
                <SelectItem value="rr">Taxa RR</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredPeople.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                selected={selected.has(person.id)}
                onToggle={toggle}
              />
            ))}
          </div>

          {filteredPeople.length === 0 && (
            <p className="text-center text-muted-foreground py-8">Nenhum resultado encontrado.</p>
          )}

          {/* Footer button */}
          {selected.size > 0 && (
            <div className="flex justify-center pt-4">
              <Button size="lg" className="gap-2" onClick={() => setActiveTab("analytics")}>
                <BarChart3 className="h-4 w-4" />
                Visualizar Métricas ({selected.size})
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {(() => {
            const selectedPeople = mockPeople.filter((p) => selected.has(p.id));
            if (analyticsRenderer && selectedPeople.length > 0) {
              return analyticsRenderer(selectedPeople);
            }
            return (
              <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4">
                <div className="p-4 rounded-full bg-muted">
                  <BarChart3 className="h-10 w-10 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Selecione ao menos um colaborador na aba Seleção para visualizar os dados.
                </p>
                <Button variant="outline" size="sm" onClick={() => setActiveTab("selecao")}>
                  Ir para Seleção
                </Button>
              </div>
            );
          })()}
        </TabsContent>

        <TabsContent value="comparacao">
          <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4">
            <div className="p-4 rounded-full bg-muted">
              <BarChart3 className="h-10 w-10 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Em breve esta aba estará disponível.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default IndividualMetricsPage;
