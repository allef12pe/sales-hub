import { useEffect, useRef, useCallback, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  DndContext, DragOverlay, closestCenter,
  useSensor, useSensors, PointerSensor,
  type DragStartEvent, type DragEndEvent,
} from "@dnd-kit/core";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useLeadsKanbanColumn, type KanbanLead } from "@/hooks/useLeadsKanban";
import { useLeadStatuses } from "@/hooks/useLeadStatuses";
import { LeadCard, type LeadCardData } from "./LeadCard";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { DynamicFilter } from "./DynamicFilterBuilder";
import { getRequiredStatusFields, getMissingRequiredFields } from "@/lib/statusValidation";
import { MissingFieldsModal } from "@/components/shared/MissingFieldsModal";

interface Props {
  search?: string;
  filters?: DynamicFilter[];
  onDetail: (lead: LeadCardData) => void;
}

export function LeadsKanbanView({ search, filters, onDetail }: Props) {
  const { data: statuses, isLoading: statusesLoading } = useLeadStatuses();
  const [activeCard, setActiveCard] = useState<KanbanLead | null>(null);
  const [missingFields, setMissingFields] = useState<{
    leadId: number;
    statusId: number;
    statusLabel: string;
  } | null>(null);
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const columns: { statusId: number | null; label: string }[] = [
    { statusId: null, label: "Sem Status" },
    ...(statuses ?? []).map((s) => ({ statusId: s.id, label: s.status })),
  ];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCard(event.active.data.current?.lead ?? null);
  };

  const applyStatus = async (leadId: number, statusId: number | null) => {
    const { error } = await supabase.rpc("update_lead_status_id", {
      p_lead_id: leadId,
      p_status_id: statusId,
    } as any);
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ["leads-kanban"] });
    toast.success("Status atualizado");
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveCard(null);
    const { active, over } = event;
    if (!over) return;

    const leadId = active.data.current?.lead?.id;
    const targetStatusId = over.data.current?.statusId as number | null;
    const sourceStatusId = active.data.current?.lead?.status_id as number | null;

    if (leadId == null || targetStatusId === sourceStatusId) return;

    try {
      if (targetStatusId) {
        const campos = await getRequiredStatusFields("lead", leadId, targetStatusId);
        const missing = getMissingRequiredFields(campos);
        if (missing.length > 0) {
          const targetLabel = (statuses ?? []).find((s) => s.id === targetStatusId)?.status ?? "";
          setMissingFields({ leadId, statusId: targetStatusId, statusLabel: targetLabel });
          return;
        }
      }
      await applyStatus(leadId, targetStatusId);
    } catch {
      toast.error("Erro ao atualizar status");
    }
  };

  if (statusesLoading) {
    return (
      <div className="flex gap-4 p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="w-72 h-96 rounded-xl shrink-0" />
        ))}
      </div>
    );
  }

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 h-full min-h-0 overflow-x-auto px-1 pb-2">
          {columns.map((col) => (
            <KanbanColumn
              key={col.statusId ?? "null"}
              statusId={col.statusId}
              label={col.label}
              search={search}
              filters={filters}
              onDetail={onDetail}
            />
          ))}
        </div>
        <DragOverlay>
          {activeCard && (
            <div className="w-72 opacity-90">
              <LeadCard lead={activeCard as unknown as LeadCardData} onDetail={() => {}} compact />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {missingFields && (
        <MissingFieldsModal
          open={!!missingFields}
          onOpenChange={(o) => !o && setMissingFields(null)}
          entidadeTipo="lead"
          entityId={missingFields.leadId}
          statusId={missingFields.statusId}
          statusLabel={missingFields.statusLabel}
          onComplete={async () => {
            try {
              await applyStatus(missingFields.leadId, missingFields.statusId);
            } catch {
              toast.error("Erro ao atualizar status");
            }
          }}
        />
      )}
    </>
  );
}

function KanbanColumn({
  statusId, label, search, filters, onDetail,
}: {
  statusId: number | null;
  label: string;
  search?: string;
  filters?: DynamicFilter[];
  onDetail: (lead: LeadCardData) => void;
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useLeadsKanbanColumn({ statusId, search, filters });

  const { setNodeRef, isOver } = useDroppable({
    id: `column-${statusId ?? "null"}`,
    data: { statusId },
  });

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
    <div
      ref={setNodeRef}
      className={`flex flex-col w-72 shrink-0 bg-muted/30 rounded-xl border transition-colors ${
        isOver ? "border-primary/50 bg-primary/5" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        <span className="text-sm font-semibold truncate">{label}</span>
        <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">{total}</span>
      </div>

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
            <DraggableCard key={lead.id} lead={lead} onDetail={onDetail} />
          ))
        )}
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

function DraggableCard({ lead, onDetail }: { lead: KanbanLead; onDetail: (lead: LeadCardData) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `lead-${lead.id}`,
    data: { lead },
  });

  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)`, opacity: isDragging ? 0.4 : 1 }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-grab active:cursor-grabbing touch-none"
    >
      <LeadCard lead={lead as unknown as LeadCardData} onDetail={onDetail} compact />
    </div>
  );
}
