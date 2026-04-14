import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Search, LayoutList, Columns } from "lucide-react";
import { useLeadsPaginated } from "@/hooks/useLeadsPaginated";
import { useLeadsColumnPreferences } from "@/hooks/useLeadsColumnPreferences";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DynamicFilterBuilder, type DynamicFilter } from "@/components/leads/DynamicFilterBuilder";
import { LeadsListView } from "@/components/leads/LeadsListView";
import { LeadsKanbanView } from "@/components/leads/LeadsKanbanView";
import { LeadProfileView } from "@/components/leads/LeadProfileView";
import { useLeadIdByNumber } from "@/hooks/useLeadDetail";
import { Skeleton } from "@/components/ui/skeleton";
import type { LeadCardData } from "@/components/leads/LeadCard";

type ViewMode = "list" | "kanban";

export default function Leads() {
  const { leadNumber } = useParams<{ leadNumber: string }>();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [dynamicFilters, setDynamicFilters] = useState<DynamicFilter[]>([]);

  const parsedLeadNumber = leadNumber ? parseInt(leadNumber, 10) : null;

  // Resolve the internal ID from leadNumber
  const { data: resolvedLeadId, isLoading: loadingLeadId, isError: errorLeadId } = useLeadIdByNumber(
    parsedLeadNumber && !isNaN(parsedLeadNumber) ? parsedLeadNumber : null
  );

  const { allColumns, visibleKeys, orderedVisible, columnWidths, toggleColumn, setColumnWidth, reorderColumns } = useLeadsColumnPreferences();

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => { setPage(1); }, [dynamicFilters]);

  const { data: paginatedData, isLoading, isFetching } = useLeadsPaginated({
    page, pageSize,
    search: debouncedSearch || undefined,
    filters: dynamicFilters.length ? dynamicFilters : undefined,
  });

  const handleDetail = (lead: LeadCardData) => navigate(`/leads/${lead.lead_number}`);

  // Show profile subview when a leadNumber is in the URL
  if (parsedLeadNumber && !isNaN(parsedLeadNumber)) {
    if (loadingLeadId) {
      return (
        <div className="flex flex-col gap-4 p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      );
    }
    if (!resolvedLeadId && !errorLeadId) {
      return (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <p className="text-muted-foreground">Lead #{parsedLeadNumber} não encontrado.</p>
          <Button variant="outline" size="sm" onClick={() => navigate("/leads")}>Voltar</Button>
        </div>
      );
    }
    if (errorLeadId) {
      return (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <p className="text-destructive">Erro ao carregar lead #{parsedLeadNumber}.</p>
          <Button variant="outline" size="sm" onClick={() => navigate("/leads")}>Voltar</Button>
        </div>
      );
    }
    return (
      <div className="flex flex-col h-full min-h-0 w-full">
        <LeadProfileView leadId={resolvedLeadId} onBack={() => navigate("/leads")} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      <div className="shrink-0 bg-background space-y-3 border-b border-border pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Leads</h1>
            <p className="text-sm text-muted-foreground">Visualize e gerencie os leads do pipeline</p>
          </div>
          <div className="flex items-center gap-1 border border-border rounded-lg p-0.5">
            <Button variant={viewMode === "list" ? "default" : "ghost"} size="sm" className="h-7 px-2.5" onClick={() => setViewMode("list")}>
              <LayoutList className="h-3.5 w-3.5" />
            </Button>
            <Button variant={viewMode === "kanban" ? "default" : "ghost"} size="sm" className="h-7 px-2.5" onClick={() => setViewMode("kanban")}>
              <Columns className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Nome, email, telefone, Lead #..." className="pl-9 w-64 h-8 text-xs" />
          </div>
          <DynamicFilterBuilder filters={dynamicFilters} onChange={setDynamicFilters} />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden pt-1">
        {viewMode === "list" ? (
          <LeadsListView
            leads={paginatedData?.data ?? []}
            total={paginatedData?.total ?? 0}
            page={page}
            pageSize={pageSize}
            isLoading={isLoading}
            isFetching={isFetching}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
            onDetail={handleDetail}
            orderedVisible={orderedVisible}
            allColumns={allColumns}
            visibleKeys={visibleKeys}
            onToggleColumn={toggleColumn}
            columnWidths={columnWidths}
            onColumnResize={setColumnWidth}
            onReorderColumns={reorderColumns}
          />
        ) : (
          <LeadsKanbanView
            search={debouncedSearch || undefined}
            filters={dynamicFilters.length ? dynamicFilters : undefined}
            onDetail={handleDetail}
          />
        )}
      </div>
    </div>
  );
}
