import { useEffect, useRef, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { useLeadsKanbanColumn, type KanbanLead } from "@/hooks/useLeadsKanban";
import { useLeadStatuses, type LeadStatus } from "@/hooks/useLeadStatuses";
import { LeadCard, type LeadCardData } from "./LeadCard";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  search?: string;
  campaign?: string;
  source?: string;
  sdrId?: number;
  onDetail: (lead: LeadCardData) => void;
}

export function LeadsKanbanView({ search, campaign, source, sdrId, onDetail }: Props) {
  const { data: statuses, isLoading: statusesLoading } = useLeadStatuses();

  if (statusesLoading) {
    return (
      <div className="flex gap-4 p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="w-72 h-96 rounded-xl shrink-0" />
        ))}
      </div>
    );
  }

  const columns: { statusId: number | null; label: string }[] = [
    { statusId: null, label: "Sem Status" },
    ...(statuses ?? []).map((s) => ({ statusId: s.id, label: s.status })),
  ];

  return (
    <div className="flex gap-4 h-full min-h-0 overflow-x-auto px-1 pb-2">
      {columns.map((col) => (
        <KanbanColumn
          key={col.statusId ?? "null"}
          statusId={col.statusId}
          label={col.label}
          search={search}
          campaign={campaign}
          source={source}
          sdrId={sdrId}
          onDetail={onDetail}
        />
      ))}
    </div>
  );
}

function KanbanColumn({
  statusId, label, search, campaign, source, sdrId, onDetail,
}: {
  statusId: number | null;
  label: string;
  search?: string;
  campaign?: string;
  source?: string;
  sdrId?: number;
  onDetail: (lead: LeadCardData) => void;
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useLeadsKanbanColumn({ statusId, search, campaign, source, sdrId });

  const sentinelRef = useRef<HTMLDivElement>(null);

  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage]
  );

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(handleIntersect, { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [handleIntersect]);

  const allLeads = data?.pages.flatMap((p) => p.rows) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return (
    <div className="flex flex-col w-72 shrink-0 bg-muted/30 rounded-xl border border-border">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        <span className="text-sm font-semibold truncate">{label}</span>
        <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">
          {total}
        </span>
      </div>

      {/* Scrollable cards */}
      <div
        className="flex-1 overflow-y-auto p-2 space-y-2"
        style={{ maxHeight: "calc(100vh - 260px)", scrollbarWidth: "none" }}
      >
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))
        ) : allLeads.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">Nenhum lead</p>
        ) : (
          allLeads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead as unknown as LeadCardData}
              onDetail={onDetail}
              compact
            />
          ))
        )}
        {/* Sentinel for infinite scroll */}
        <div ref={sentinelRef} className="h-1" />
        {isFetchingNextPage && (
          <div className="flex justify-center py-2">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
    </div>
  );
}
