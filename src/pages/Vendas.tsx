import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Search, LayoutList, Columns, Plus, DollarSign } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useWonsPaginated, type PaginatedWon } from "@/hooks/useWonsPaginated";
import { useWonStatuses } from "@/hooks/useAdminCrud";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DynamicFilterBuilder, type DynamicFilter } from "@/components/leads/DynamicFilterBuilder";
import { VendaCard } from "@/components/vendas/VendaCard";
import { VendasKanbanView } from "@/components/vendas/VendasKanbanView";
import { VendaProfileView } from "@/components/vendas/VendaProfileView";
import CriarVendaModal from "@/components/vendas/CriarVendaModal";
import { usePermissoes } from "@/hooks/usePermissoes";

type ViewMode = "cards" | "kanban";

export default function Vendas() {
  const { vendaId } = useParams<{ vendaId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canCreateVendas } = usePermissoes();
  const { data: statuses } = useWonStatuses();

  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(24);
  const [dynamicFilters, setDynamicFilters] = useState<DynamicFilter[]>([]);
  const [activeStatusId, setActiveStatusId] = useState<string>("all");
  const [criarOpen, setCriarOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => { setPage(1); }, [dynamicFilters, activeStatusId]);

  const statusIdFilter = activeStatusId === "all" ? undefined : Number(activeStatusId);

  const { data: paginatedData, isLoading, refetch } = useWonsPaginated({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    statusId: statusIdFilter,
    filters: dynamicFilters.length ? dynamicFilters : undefined,
  });

  const totalPages = Math.ceil((paginatedData?.total ?? 0) / pageSize);

  const parsedVendaId = vendaId ? parseInt(vendaId, 10) : null;

  // Show profile view when vendaId is in the URL
  if (parsedVendaId && !isNaN(parsedVendaId)) {
    return (
      <div className="flex flex-col h-full min-h-0 w-full">
        <VendaProfileView wonId={parsedVendaId} onBack={() => navigate("/vendas")} />
      </div>
    );
  }

  const handleDetail = (venda: PaginatedWon) => {
    navigate(`/vendas/${venda.id}`);
  };

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      <div className="shrink-0 bg-background space-y-3 border-b border-border pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Vendas</h1>
            <p className="text-sm text-muted-foreground">Gerencie e acompanhe todas as vendas</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 border border-border rounded-lg p-0.5">
              <Button variant={viewMode === "cards" ? "default" : "ghost"} size="sm" className="h-7 px-2.5" onClick={() => setViewMode("cards")}>
                <LayoutList className="h-3.5 w-3.5" />
              </Button>
              <Button variant={viewMode === "kanban" ? "default" : "ghost"} size="sm" className="h-7 px-2.5" onClick={() => setViewMode("kanban")}>
                <Columns className="h-3.5 w-3.5" />
              </Button>
            </div>
            {canCreateVendas && (
              <Button onClick={() => setCriarOpen(true)} size="sm">
                <Plus className="h-4 w-4 mr-1" /> Nova venda
              </Button>
            )}
          </div>
        </div>

        <Tabs value={activeStatusId} onValueChange={setActiveStatusId}>
          <TabsList className="h-8">
            <TabsTrigger value="all" className="text-xs px-3 h-7">Todas</TabsTrigger>
            {(statuses ?? []).map(s => (
              <TabsTrigger key={s.id} value={String(s.id)} className="text-xs px-3 h-7">
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Nome, empresa, lead #..."
              className="pl-9 w-64 h-8 text-xs"
            />
          </div>
          <DynamicFilterBuilder
            filters={dynamicFilters}
            onChange={setDynamicFilters}
            entidadeTipo="won"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden pt-4">
        {viewMode === "cards" ? (
          <div className="h-full overflow-y-auto">
            {isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-40 rounded-xl" />
                ))}
              </div>
            ) : (paginatedData?.data ?? []).length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <DollarSign className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>Nenhuma venda encontrada.</p>
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(paginatedData?.data ?? []).map(v => (
                    <VendaCard key={v.id} venda={v} onDetail={handleDetail} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 py-4">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                      Anterior
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Página {page} de {totalPages} ({paginatedData?.total} vendas)
                    </span>
                    <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                      Próxima
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <VendasKanbanView
            search={debouncedSearch || undefined}
            filters={dynamicFilters.length ? dynamicFilters : undefined}
            onDetail={handleDetail}
          />
        )}
      </div>

      {canCreateVendas && (
        <CriarVendaModal
          open={criarOpen}
          onClose={() => setCriarOpen(false)}
          onCreated={() => { setCriarOpen(false); refetch(); }}
        />
      )}
    </div>
  );
}
