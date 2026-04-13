import { useCallback, useRef, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ColumnConfigDropdown } from "./ColumnConfigDropdown";
import { getClassificacao, type LeadCardData } from "./LeadCard";
import type { PaginatedLead } from "@/hooks/useLeadsPaginated";
import type { ColumnDef } from "@/hooks/useLeadsColumnPreferences";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Props {
  leads: PaginatedLead[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  isFetching: boolean;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  onDetail: (lead: LeadCardData) => void;
  orderedVisible: string[];
  allColumns: ColumnDef[];
  visibleKeys: string[];
  onToggleColumn: (key: string) => void;
  columnWidths: Record<string, number>;
  onColumnResize: (key: string, width: number) => void;
  onReorderColumns: (newOrder: string[]) => void;
}

function getCellValue(lead: PaginatedLead, key: string): React.ReactNode {
  switch (key) {
    case "lead_number":
      return lead.lead_number ?? "—";
    case "nome":
      return lead.nome ?? "—";
    case "empresa":
      return lead.empresa ?? "—";
    case "telefone":
      return lead.telefone ?? "—";
    case "email":
      return lead.email ?? "—";
    case "sdr_name":
      return lead.sdr_name ?? "—";
    case "status_name":
      return lead.status_name ? (
        <Badge variant="outline" className="text-xs">{lead.status_name}</Badge>
      ) : "—";
    case "classificacao": {
      const c = getClassificacao(lead);
      return <Badge variant={c.variant} className="text-xs">{c.label}</Badge>;
    }
    case "campaign":
      return lead.campaign ?? "—";
    case "source_name":
      return lead.source_name ?? "—";
    case "created_at":
      return format(new Date(lead.created_at), "dd/MM/yy HH:mm", { locale: ptBR });
    default:
      return "—";
  }
}

function getColStyle(width?: number): React.CSSProperties | undefined {
  if (!width) return undefined;
  return { width: `${width}px`, minWidth: `${width}px`, maxWidth: `${width}px` };
}

function SortableHeader({
  colKey,
  label,
  width,
  onResize,
  isLast,
}: {
  colKey: string;
  label: string;
  width?: number;
  onResize: (key: string, width: number) => void;
  isLast?: boolean;
}) {
  const headerRef = useRef<HTMLTableCellElement>(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: colKey });

  const style: React.CSSProperties = {
    ...getColStyle(width),
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startWidth = headerRef.current?.offsetWidth ?? 120;

      const onMouseMove = (me: MouseEvent) => {
        const newWidth = Math.max(60, startWidth + (me.clientX - startX));
        if (headerRef.current) {
          headerRef.current.style.width = `${newWidth}px`;
          headerRef.current.style.minWidth = `${newWidth}px`;
          headerRef.current.style.maxWidth = `${newWidth}px`;
        }
      };

      const onMouseUp = (me: MouseEvent) => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        const finalWidth = Math.max(60, startWidth + (me.clientX - startX));
        onResize(colKey, finalWidth);
      };

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    },
    [colKey, onResize]
  );

  return (
    <th
      ref={(node) => {
        setNodeRef(node);
        (headerRef as any).current = node;
      }}
      className={`h-10 px-3 text-left align-middle text-xs font-medium text-muted-foreground whitespace-nowrap relative select-none ${
        !isLast ? "border-r border-border/40" : ""
      }`}
      style={style}
    >
      <div className="flex items-center gap-1">
        <span
          className="cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-muted-foreground"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3 w-3" />
        </span>
        <span className="truncate">{label}</span>
      </div>
      {!isLast && (
        <div
          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-primary/30 transition-colors"
          onMouseDown={handleMouseDown}
        />
      )}
    </th>
  );
}

export function LeadsListView({
  leads, total, page, pageSize, isLoading, isFetching,
  onPageChange, onPageSizeChange, onDetail,
  orderedVisible, allColumns, visibleKeys, onToggleColumn,
  columnWidths, onColumnResize, onReorderColumns,
}: Props) {
  const totalPages = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = orderedVisible.indexOf(active.id as string);
      const newIndex = orderedVisible.indexOf(over.id as string);
      if (oldIndex === -1 || newIndex === -1) return;
      onReorderColumns(arrayMove(orderedVisible, oldIndex, newIndex));
    },
    [orderedVisible, onReorderColumns]
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      {isFetching && !isLoading && (
        <Progress value={100} className="h-0.5 w-full rounded-none animate-pulse" />
      )}

      <div className="flex items-center justify-between px-1 py-2 shrink-0">
        <div className="flex items-center gap-2">
          <ColumnConfigDropdown
            allColumns={allColumns}
            visibleKeys={visibleKeys}
            onToggle={onToggleColumn}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Por página:</span>
          <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
            <SelectTrigger className="w-16 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Single scrollable container: overflow-x shared, overflow-y scrollable, thead sticky */}
      <div className="flex-1 min-h-0 overflow-auto">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <table className="min-w-full" style={{ tableLayout: "fixed" }}>
            <thead className="sticky top-0 z-10 bg-background border-b border-border">
              <SortableContext items={orderedVisible} strategy={horizontalListSortingStrategy}>
                <tr>
                  {orderedVisible.map((key, idx) => {
                    const col = allColumns.find((c) => c.key === key);
                    return (
                      <SortableHeader
                        key={key}
                        colKey={key}
                        label={col?.label ?? key}
                        width={columnWidths[key]}
                        onResize={onColumnResize}
                        isLast={idx === orderedVisible.length - 1}
                      />
                    );
                  })}
                </tr>
              </SortableContext>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b">
                      {orderedVisible.map((key) => (
                        <td key={key} className="p-3 align-middle" style={getColStyle(columnWidths[key])}>
                          <Skeleton className="h-4 w-20" />
                        </td>
                      ))}
                    </tr>
                  ))
                : leads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="border-b transition-colors hover:bg-muted/50 cursor-pointer"
                      onClick={() => onDetail(lead as unknown as LeadCardData)}
                    >
                      {orderedVisible.map((key) => (
                        <td
                          key={key}
                          className="px-3 py-2 align-middle text-xs overflow-hidden text-ellipsis whitespace-nowrap"
                          style={getColStyle(columnWidths[key])}
                        >
                          {getCellValue(lead, key)}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </DndContext>
      </div>

      <div className="flex items-center justify-between px-2 py-3 border-t border-border shrink-0">
        <span className="text-xs text-muted-foreground">
          {total > 0 ? `Mostrando ${from}-${to} de ${total}` : "Nenhum lead encontrado"}
        </span>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft className="h-3 w-3 mr-1" /> Anterior
          </Button>
          <span className="text-xs text-muted-foreground px-2">{page} / {totalPages || 1}</span>
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Próximo <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
