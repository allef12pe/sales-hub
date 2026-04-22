import { useEffect, useRef, useCallback, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  DndContext, DragOverlay, closestCenter,
  useSensor, useSensors, PointerSensor,
  type DragStartEvent, type DragEndEvent,
} from "@dnd-kit/core";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useWonsKanbanColumn, type KanbanWon } from "@/hooks/useWonsKanban";
import { useWonStatuses } from "@/hooks/useAdminCrud";
import { VendaCard } from "./VendaCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";
import type { PaginatedWon } from "@/hooks/useWonsPaginated";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getRequiredStatusFields, getMissingRequiredFields } from "@/lib/statusValidation";
import { MissingFieldsModal } from "@/components/shared/MissingFieldsModal";
import { usePermissoes } from "@/hooks/usePermissoes";

interface Props {
  search?: string;
  filters?: DynamicFilter[];
  onDetail: (v: PaginatedWon) => void;
}

export function VendasKanbanView({ search, filters, onDetail }: Props) {
  const { data: statuses, isLoading: statusesLoading } = useWonStatuses();
  const { hasPermission, isAdmin } = usePermissoes();
  const [activeCard, setActiveCard] = useState<KanbanWon | null>(null);
  const [missingFields, setMissingFields] = useState<{
    wonId: number;
    statusId: number;
    statusLabel: string;
  } | null>(null);
  const queryClient = useQueryClient();

  const applyStatus = async (wonId: number, statusId: number) => {
    const { error } = await supabase.rpc("update_won_status" as any, {
      p_won_id: wonId,
      p_status_id: statusId,
    });
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ["wons-kanban"] });
    queryClient.invalidateQueries({ queryKey: ["wons-paginated"] });
    queryClient.invalidateQueries({ queryKey: ["won-detail", wonId] });
    toast.success("Status atualizado");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const columns = [
    { statusId: null as number | null, label: "Sem Status" },
    ...(statuses ?? []).map((s) => ({ statusId: s.id as number | null, label: s.label })),
  ];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCard(event.active.data.current?.venda ?? null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const venda = event.active.data.current?.venda as KanbanWon | undefined;
    setActiveCard(null);
    if (!venda || !event.over) return;

    const targetStatusId = event.over.data.current?.statusId as number | null;
    const sourceStatusId = venda.status_id as number | null;
    if (targetStatusId === sourceStatusId || targetStatusId == null) return;

    try {
      const campos = await getRequiredStatusFields("won", venda.id, targetStatusId);
      const missing = getMissingRequiredFields(campos, { hasPermission, isAdmin });
      if (missing.length > 0) {
        const targetLabel = (statuses ?? []).find((s) => s.id === targetStatusId)?.label ?? "";
        setMissingFields({ wonId: venda.id, statusId: targetStatusId, statusLabel: targetLabel });
        return;
      }
      await applyStatus(venda.id, targetStatusId);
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
              <VendaCard venda={activeCard as unknown as PaginatedWon} onDetail={() => {}} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {missingFields && (
        <MissingFieldsModal
          open={!!missingFields}
          onOpenChange={(o) => !o && setMissingFields(null)}
          entidadeTipo="won"
          entityId={missingFields.wonId}
          statusId={missingFields.statusId}
          statusLabel={missingFields.statusLabel}
          onComplete={async () => {
            try {
              await applyStatus(missingFields.wonId, missingFields.statusId);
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
  onDetail: (v: PaginatedWon) => void;
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useWonsKanbanColumn({ statusId, search, filters });

  const { setNodeRef, isOver } = useDroppable({
    id: `won-col-${statusId ?? "null"}`,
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

  const allItems = data?.pages.flatMap((p) => p.rows) ?? [];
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
        ) : allItems.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">Nenhuma venda</p>
        ) : (
          allItems.map((item) => (
            <DraggableVendaCard key={item.id} venda={item} onDetail={onDetail} />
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

function DraggableVendaCard({ venda, onDetail }: { venda: KanbanWon; onDetail: (v: PaginatedWon) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `won-${venda.id}`,
    data: { venda },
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
      <VendaCard venda={venda as unknown as PaginatedWon} onDetail={onDetail} />
    </div>
  );
}
