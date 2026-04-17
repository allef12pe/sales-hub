import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  useLeadStatuses,
  useReuniaoStatuses,
  useWonStatuses,
  useAdminMutations,
  type LeadStatus,
  type ReuniaoStatus,
  type WonStatus,
} from "@/hooks/useAdminCrud";
import {
  useStatusFormularioCampos,
  useUpsertStatusFormulario,
  useMultiEntidadeAtributos,
} from "@/hooks/useStatusFormulario";
import { toast } from "sonner";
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
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// ── Generic sortable row ──
function SortableRow({
  id,
  index,
  label,
  onEdit,
  onDelete,
}: {
  id: number;
  index: number;
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  return (
    <TableRow ref={setNodeRef} style={style}>
      <TableCell className="w-12">
        <div className="flex items-center gap-1">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <span className="text-xs text-muted-foreground font-mono w-4">{index + 1}</span>
        </div>
      </TableCell>
      <TableCell className="font-medium">{label}</TableCell>
      <TableCell className="w-24">
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

// ── Entity type labels ──
const ENTITY_LABELS: Record<string, string> = {
  won: "Venda",
  lead: "Lead",
  reuniao: "Reunião",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
};

// ── Unified Status Edit Modal ──
function StatusEditModal({
  open,
  onClose,
  entidadeTipo,
  statusId,
  statusLabel,
  isNew,
  onSaveName,
  relatedEntityTypes,
}: {
  open: boolean;
  onClose: () => void;
  entidadeTipo: string;
  statusId: number;
  statusLabel: string;
  isNew: boolean;
  onSaveName: (nome: string) => Promise<void>;
  relatedEntityTypes: string[];
}) {
  const [nome, setNome] = useState(statusLabel);
  const [saving, setSaving] = useState(false);

  // Form fields config
  const { data: currentCampos = [] } = useStatusFormularioCampos(entidadeTipo, isNew ? null : statusId);
  const { data: atributosGrupos = [] } = useMultiEntidadeAtributos(relatedEntityTypes);
  const upsertFormMutation = useUpsertStatusFormulario();

  const [selected, setSelected] = useState<Map<number, { ordem: number; obrigatorio: boolean }>>(new Map());
  const [initialized, setInitialized] = useState(false);

  // Init from current config
  useMemo(() => {
    if (currentCampos.length > 0 && !initialized) {
      const m = new Map<number, { ordem: number; obrigatorio: boolean }>();
      currentCampos.forEach((c) => m.set(c.entidade_atributo_id, { ordem: c.ordem, obrigatorio: c.obrigatorio }));
      setSelected(m);
      setInitialized(true);
    }
  }, [currentCampos, initialized]);

  // Reset state on reopen
  useMemo(() => {
    if (open) {
      setNome(statusLabel);
      setInitialized(false);
      if (isNew) setSelected(new Map());
    }
  }, [open, statusLabel, isNew]);

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(id)) next.delete(id);
      else next.set(id, { ordem: next.size, obrigatorio: false });
      return next;
    });
  };

  const toggleObrigatorio = (id: number) => {
    setSelected((prev) => {
      const next = new Map(prev);
      const cur = next.get(id);
      if (cur) next.set(id, { ...cur, obrigatorio: !cur.obrigatorio });
      return next;
    });
  };

  const handleSave = async () => {
    if (!nome.trim()) {
      toast.error("Nome obrigatório");
      return;
    }
    setSaving(true);
    try {
      await onSaveName(nome);

      // Save form fields config (only for existing statuses)
      if (!isNew && statusId > 0) {
        const campos = Array.from(selected.entries()).map(([attrId, cfg], i) => ({
          entidade_atributo_id: attrId,
          ordem: i,
          obrigatorio: cfg.obrigatorio,
        }));
        await upsertFormMutation.mutateAsync({ entidadeTipo, statusId, campos });
      }
      onClose();
    } catch {
      // errors handled by mutations
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>{isNew ? "Novo status" : "Editar status"}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 flex flex-col space-y-5 py-2 overflow-hidden">
          {/* Name */}
          <div className="space-y-1.5 shrink-0">
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input placeholder="Nome do status" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>

          {/* Form fields config (only for existing statuses) */}
          {!isNew && (
            <>
              <Separator className="shrink-0" />
              <div className="flex flex-col flex-1 min-h-0 space-y-2">
                <Label className="text-xs text-muted-foreground font-semibold shrink-0">Campos do formulário</Label>
                <p className="text-[11px] text-muted-foreground shrink-0">
                  Selecione os campos que devem ser preenchidos nesta etapa.
                </p>
                <ScrollArea className="flex-1 min-h-0 overflow-y-auto">
                  {atributosGrupos.map((grupo) => (
                    <div key={grupo.entidadeTipo} className="mb-3">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-2">
                        {ENTITY_LABELS[grupo.entidadeTipo] ?? grupo.entidadeTipo}
                      </p>
                      {grupo.atributos.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground px-2 italic">Nenhum atributo.</p>
                      ) : (
                        grupo.atributos.map((attr) => {
                          const isSelected = selected.has(attr.id);
                          const cfg = selected.get(attr.id);
                          return (
                            <div
                              key={attr.id}
                              className="flex items-center gap-3 px-2 py-1.5 rounded hover:bg-accent/50"
                            >
                              <Checkbox checked={isSelected} onCheckedChange={() => toggle(attr.id)} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{attr.label}</p>
                                <p className="text-[10px] text-muted-foreground">
                                  {attr.code} · {attr.dado_tipo}
                                </p>
                              </div>
                              {isSelected && (
                                <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                                  <Checkbox
                                    checked={cfg?.obrigatorio ?? false}
                                    onCheckedChange={() => toggleObrigatorio(attr.id)}
                                    className="h-3.5 w-3.5"
                                  />
                                  Obrigatório
                                </label>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  ))}
                </ScrollArea>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Generic Status Tab ──
function GenericStatusTab<T extends { id: number; ordem: number }>({
  entidadeTipo,
  statuses,
  isLoading,
  getLabel,
  onUpsert,
  onDelete,
  onReorder,
  relatedEntityTypes,
}: {
  entidadeTipo: string;
  statuses: T[];
  isLoading: boolean;
  getLabel: (s: T) => string;
  onUpsert: (p: { id?: number; nome: string; ordem: number }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onReorder: (ids: number[]) => Promise<void>;
  relatedEntityTypes: string[];
}) {
  const [editing, setEditing] = useState<{ item: T; isNew: boolean } | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [items, setItems] = useState<T[]>([]);

  const sortedItems = useMemo(() => {
    const sorted = [...statuses].sort((a, b) => a.ordem - b.ordem);
    return items.length > 0 ? items : sorted;
  }, [statuses, items]);

  useMemo(() => {
    if (statuses.length > 0) setItems([...statuses].sort((a, b) => a.ordem - b.ordem));
  }, [statuses]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const openNew = () => setEditing({ item: { id: 0, ordem: sortedItems.length + 1 } as T, isNew: true });
  const openEdit = (s: T) => setEditing({ item: s, isNew: false });

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sortedItems.findIndex((i) => i.id === active.id);
    const newIndex = sortedItems.findIndex((i) => i.id === over.id);
    const newItems = arrayMove(sortedItems, oldIndex, newIndex);
    setItems(newItems);
    await onReorder(newItems.map((i) => i.id));
  };

  const handleDelete = async () => {
    if (deleting) {
      await onDelete(deleting.id);
      toast.success("Status excluído!");
      setDeleting(null);
    }
  };

  return (
    <>
      <div className="flex justify-end mb-3">
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4 mr-1" /> Adicionar
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <SortableContext items={sortedItems.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                {sortedItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      Nenhum status cadastrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedItems.map((s, i) => (
                    <SortableRow
                      key={s.id}
                      id={s.id}
                      index={i}
                      label={getLabel(s)}
                      onEdit={() => openEdit(s)}
                      onDelete={() => setDeleting(s)}
                    />
                  ))
                )}
              </SortableContext>
            </TableBody>
          </Table>
        </DndContext>
      )}

      {editing && (
        <StatusEditModal
          open
          onClose={() => setEditing(null)}
          entidadeTipo={entidadeTipo}
          statusId={editing.item.id}
          statusLabel={editing.isNew ? "" : getLabel(editing.item)}
          isNew={editing.isNew}
          onSaveName={async (nome) => {
            await onUpsert({
              id: editing.isNew ? undefined : editing.item.id,
              nome,
              ordem: editing.item.ordem,
            });
            toast.success("Status salvo!");
          }}
          relatedEntityTypes={relatedEntityTypes}
        />
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir status?</AlertDialogTitle>
            <AlertDialogDescription>Isso não pode ser desfeito.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── Tabs ──
function LeadStatusTab() {
  const { data: statuses = [], isLoading } = useLeadStatuses();
  const { upsertLeadStatus, deleteLeadStatus, reorderLeadStatuses } = useAdminMutations();

  return (
    <GenericStatusTab<LeadStatus>
      entidadeTipo="lead"
      statuses={statuses}
      isLoading={isLoading}
      getLabel={(s) => s.status}
      onUpsert={async (p) => {
        await upsertLeadStatus({ p_id: p.id, p_status: p.nome, p_ordem: p.ordem });
      }}
      onDelete={deleteLeadStatus}
      onReorder={reorderLeadStatuses}
      relatedEntityTypes={["lead", "lead_perfil", "cliente"]}
    />
  );
}

function ReuniaoStatusTab() {
  const { data: statuses = [], isLoading } = useReuniaoStatuses();
  const { upsertReuniaoStatus, deleteReuniaoStatus, reorderReuniaoStatuses } = useAdminMutations();

  return (
    <GenericStatusTab<ReuniaoStatus>
      entidadeTipo="reuniao"
      statuses={statuses}
      isLoading={isLoading}
      getLabel={(s) => s.label}
      onUpsert={async (p) => {
        await upsertReuniaoStatus({ p_id: p.id, p_label: p.nome, p_ordem: p.ordem });
      }}
      onDelete={deleteReuniaoStatus}
      onReorder={reorderReuniaoStatuses}
      relatedEntityTypes={["reuniao", "lead", "lead_perfil"]}
    />
  );
}

function WonStatusTab() {
  const { data: statuses = [], isLoading } = useWonStatuses();
  const { upsertWonStatus, deleteWonStatus, reorderWonStatuses } = useAdminMutations();

  return (
    <GenericStatusTab<WonStatus>
      entidadeTipo="won"
      statuses={statuses}
      isLoading={isLoading}
      getLabel={(s) => s.label}
      onUpsert={async (p) => {
        await upsertWonStatus({ p_id: p.id, p_nome: p.nome, p_ordem: p.ordem });
      }}
      onDelete={deleteWonStatus}
      onReorder={reorderWonStatuses}
      relatedEntityTypes={["won", "lead", "lead_perfil", "cliente", "pagamento", "reuniao", "contrato"]}
    />
  );
}

export default function AdminFunil() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Funil" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
      />
      <div className="flex-1 min-h-0 overflow-y-auto mt-3">
        <Tabs defaultValue="leads" className="w-full">
          <TabsList>
            <TabsTrigger value="leads">Status de Lead</TabsTrigger>
            <TabsTrigger value="reunioes">Status de Reunião</TabsTrigger>
            <TabsTrigger value="wons">Status de Venda</TabsTrigger>
          </TabsList>
          <TabsContent value="leads">
            <LeadStatusTab />
          </TabsContent>
          <TabsContent value="reunioes">
            <ReuniaoStatusTab />
          </TabsContent>
          <TabsContent value="wons">
            <WonStatusTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
