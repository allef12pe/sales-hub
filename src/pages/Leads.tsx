import { useState, useEffect } from "react";
import { Search, LayoutList, Columns } from "lucide-react";
import { usePermissoes } from "@/hooks/usePermissoes";
import { useLeadsPaginated } from "@/hooks/useLeadsPaginated";
import { useLeadsColumnPreferences } from "@/hooks/useLeadsColumnPreferences";
import { useAllUsuarios } from "@/hooks/useAllUsuarios";
import { useTimes } from "@/hooks/useTimes";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LeadsFilters } from "@/components/leads/LeadsFilters";
import { DynamicFilterBuilder, type DynamicFilter } from "@/components/leads/DynamicFilterBuilder";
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
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const [dynamicFilters, setDynamicFilters] = useState<DynamicFilter[]>([]);
  const [selectedLead, setSelectedLead] = useState<LeadCardData | null>(null);

  const { canAdminister } = usePermissoes();
  const { allColumns, visibleKeys, orderedVisible, columnWidths, toggleColumn, setColumnWidth } = useLeadsColumnPreferences();

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset page on filter change
  useEffect(() => { setPage(1); }, [selectedCampaign, selectedSource, selectedUserIds, selectedTeamIds, dynamicFilters]);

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

  const { data: usuarios } = useAllUsuarios();
  const { data: times } = useTimes();

  const { data: paginatedData, isLoading, isFetching } = useLeadsPaginated({
    page, pageSize,
    search: debouncedSearch || undefined,
    campaign: selectedCampaign,
    source: selectedSource,
    sdrIds: selectedUserIds.length ? selectedUserIds : undefined,
    timeIds: selectedTeamIds.length ? selectedTeamIds : undefined,
    filters: dynamicFilters.length ? dynamicFilters : undefined,
  });

  const clearFilters = () => {
    setSelectedCampaign(undefined);
    setSelectedSource(undefined);
    setSelectedUserIds([]);
    setSelectedTeamIds([]);
    setDynamicFilters([]);
  };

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
          <LeadsFilters
            campaigns={campaigns}
            sources={sources as any}
            usuarios={usuarios}
            times={times}
            showUserFilters={canAdminister}
            selectedCampaign={selectedCampaign}
            selectedSource={selectedSource}
            selectedUserIds={selectedUserIds}
            selectedTeamIds={selectedTeamIds}
            onCampaignChange={setSelectedCampaign}
            onSourceChange={setSelectedSource}
            onUserIdsChange={setSelectedUserIds}
            onTeamIdsChange={setSelectedTeamIds}
            onClearAll={clearFilters}
          />
        </div>

        {/* Dynamic attribute filters */}
        <DynamicFilterBuilder filters={dynamicFilters} onChange={setDynamicFilters} />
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
            onDetail={setSelectedLead}
            orderedVisible={orderedVisible}
            allColumns={allColumns}
            visibleKeys={visibleKeys}
            onToggleColumn={toggleColumn}
            columnWidths={columnWidths}
            onColumnResize={setColumnWidth}
          />
        ) : (
          <LeadsKanbanView
            search={debouncedSearch || undefined}
            campaign={selectedCampaign}
            source={selectedSource}
            sdrIds={selectedUserIds.length ? selectedUserIds : undefined}
            timeIds={selectedTeamIds.length ? selectedTeamIds : undefined}
            filters={dynamicFilters.length ? dynamicFilters : undefined}
            onDetail={setSelectedLead}
          />
        )}
      </div>

      <LeadDetailModal lead={selectedLead} open={!!selectedLead} onClose={() => setSelectedLead(null)} />
    </div>
  );
}
