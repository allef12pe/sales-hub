import { useState, useEffect, useMemo } from "react";
import { Search, LayoutList, Columns, UserCircle } from "lucide-react";
import { usePermissoes } from "@/hooks/usePermissoes";
import { useLeadsPaginated, type PaginatedLead } from "@/hooks/useLeadsPaginated";
import { useLeadsColumnPreferences } from "@/hooks/useLeadsColumnPreferences";
import { useLeadStatuses } from "@/hooks/useLeadStatuses";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LeadsFilters } from "@/components/leads/LeadsFilters";
import { LeadsListView } from "@/components/leads/LeadsListView";
import { LeadsKanbanView } from "@/components/leads/LeadsKanbanView";
import { LeadDetailModal } from "@/components/leads/LeadDetailModal";
import type { LeadCardData } from "@/components/leads/LeadCard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type ViewMode = "list" | "kanban";

export default function Leads() {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedCampaign, setSelectedCampaign] = useState<string>();
  const [selectedSource, setSelectedSource] = useState<string>();
  const [selectedSdrId, setSelectedSdrId] = useState<number>();
  const [selectedLead, setSelectedLead] = useState<LeadCardData | null>(null);

  const { canAdminister } = usePermissoes();
  const { allColumns, visibleKeys, orderedVisible, toggleColumn } = useLeadsColumnPreferences();

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset page on filter change
  useEffect(() => { setPage(1); }, [selectedCampaign, selectedSource, selectedSdrId]);

  // Campaigns
  const { data: campaigns } = useQuery({
    queryKey: ["leads-distinct-campaigns"],
    queryFn: async () => {
      const { data } = await supabase.rpc("get_leads_distinct_campaigns");
      return (data as any[])?.map((d: any) => d.campaign as string) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Sources
  const { data: sources } = useQuery({
    queryKey: ["leads-distinct-sources"],
    queryFn: async () => {
      const { data } = await supabase.rpc("get_leads_distinct_sources");
      return (data as any[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // SDRs (only if canAdminister)
  const { data: sdrs } = useQuery({
    queryKey: ["sdrs-list"],
    queryFn: async () => {
      const { data } = await supabase.rpc("get_usuarios_by_funcao", { p_funcao: "SDR" } as any);
      return (data as any[])?.map((d: any) => ({ id: d.nutshell_id as number, nome: d.nome as string })) ?? [];
    },
    enabled: canAdminister,
    staleTime: 5 * 60 * 1000,
  });

  // Paginated data for list view
  const { data: paginatedData, isLoading, isFetching } = useLeadsPaginated({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    campaign: selectedCampaign,
    source: selectedSource,
    sdrId: selectedSdrId,
  });

  const clearFilters = () => {
    setSelectedCampaign(undefined);
    setSelectedSource(undefined);
    setSelectedSdrId(undefined);
  };

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      {/* Fixed header */}
      <div className="shrink-0 bg-background space-y-3 border-b border-border pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Leads</h1>
            <p className="text-sm text-muted-foreground">Visualize e gerencie os leads do pipeline</p>
          </div>
          <div className="flex items-center gap-1 border border-border rounded-lg p-0.5">
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setViewMode("list")}
            >
              <LayoutList className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={viewMode === "kanban" ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setViewMode("kanban")}
            >
              <Columns className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Nome, email, telefone, Lead #..."
              className="pl-9 w-64 h-8 text-xs"
            />
          </div>

          {/* Filters */}
          <LeadsFilters
            campaigns={campaigns}
            sources={sources as any}
            sdrs={sdrs}
            showSdrFilter={canAdminister}
            selectedCampaign={selectedCampaign}
            selectedSource={selectedSource}
            selectedSdrId={selectedSdrId}
            onCampaignChange={setSelectedCampaign}
            onSourceChange={setSelectedSource}
            onSdrChange={setSelectedSdrId}
            onClearAll={clearFilters}
          />
        </div>
      </div>

      {/* Content */}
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
            onDetail={setSelectedLead}
            orderedVisible={orderedVisible}
            allColumns={allColumns}
            visibleKeys={visibleKeys}
            onToggleColumn={toggleColumn}
          />
        ) : (
          <LeadsKanbanView
            search={debouncedSearch || undefined}
            campaign={selectedCampaign}
            source={selectedSource}
            sdrId={selectedSdrId}
            onDetail={setSelectedLead}
          />
        )}
      </div>

      <LeadDetailModal
        lead={selectedLead}
        open={!!selectedLead}
        onClose={() => setSelectedLead(null)}
      />
    </div>
  );
}
