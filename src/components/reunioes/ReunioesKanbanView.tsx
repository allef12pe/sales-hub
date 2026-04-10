import { useEffect, useRef, useCallback, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  DndContext, DragOverlay, closestCenter,
  useSensor, useSensors, PointerSensor,
  type DragStartEvent, type DragEndEvent,
} from "@dnd-kit/core";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useReunioesKanbanColumn, type KanbanReuniao } from "@/hooks/useReunioesKanban";
import { useReuniaoStatuses } from "@/hooks/useAdminCrud";
import { ReuniaoCard } from "./ReuniaoCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import type { DynamicFilter } from "@/components/leads/DynamicFilterBuilder";
import type { PaginatedReuniao } from "@/hooks/useReunioesPaginated";

interface Props {
  search?: string;
  filters?: DynamicFilter[];
  onDetail: (r: PaginatedReuniao) => void;
}

export function ReunioesKanbanView({ search, filters, onDetail }: Props) {
  const { data: statuses, isLoading: statusesLoading } = useReuniaoStatuses();
  const [activeCard, setActiveCard] = useState<KanbanReuniao | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const columns = [
    { statusId: null as number | null, label: "Sem Status" },
    ...(statuses ?? []).map((s) => ({ statusId: s.id as number | null, label: s.label })),
  ];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCard(event.active.data.current?.reuniao ?? null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveCard(null);
    // TODO: implement status update RPC for reuniões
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
            <ReuniaoCard reuniao={activeCard as unknown as PaginatedReuniao} onDetail={() => {}} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({
  statusId, label, search, filters, onDetail,
}: {
  statusId: number | null;
  label: string;
  search?: string;
  filters?: DynamicFilter[];
  onDetail: (r: PaginatedReuniao) => void;
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useReunioesKanbanColumn({ statusId, search, filters });

  const { setNodeRef, isOver } = useDroppable({
    id: `reuniao-col-${statusId ?? "null"}`,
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
          <p className="text-xs text-muted-foreground text-center py-8">Nenhuma reunião</p>
        ) : (
          allItems.map((item) => (
            <DraggableReuniaoCard key={item.id} reuniao={item} onDetail={onDetail} />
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

function DraggableReuniaoCard({ reuniao, onDetail }: { reuniao: KanbanReuniao; onDetail: (r: PaginatedReuniao) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `reuniao-${reuniao.id}`,
    data: { reuniao },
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
      <ReuniaoCard reuniao={reuniao as unknown as PaginatedReuniao} onDetail={onDetail} />
    </div>
  );
}
