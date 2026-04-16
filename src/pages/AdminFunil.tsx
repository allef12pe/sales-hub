import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, GripVertical, Settings2 } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useLeadStatuses, useReuniaoStatuses, useWonStatuses, useAdminMutations, LeadStatus, ReuniaoStatus, WonStatus } from "@/hooks/useAdminCrud";
import { useEntidadeAtributos } from "@/hooks/useAdminCrud";
import { useStatusFormularioCampos, useUpsertStatusFormulario } from "@/hooks/useStatusFormulario";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Sortable row component for Lead Status
function SortableLeadRow({ s, index, onEdit, onDelete }: {
  s: LeadStatus; index: number;
  onEdit: (s: LeadStatus) => void; onDelete: (s: LeadStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  return (
    <TableRow ref={setNodeRef} style={style}>
      <TableCell className="w-12 text-center">
        <div className="flex items-center gap-1">
          <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
            <GripVertical className="h-4 w-4" />
          </button>
          <span className="text-xs text-muted-foreground font-mono w-4">{index + 1}</span>
        </div>
      </TableCell>
      <TableCell className="font-medium">{s.status}</TableCell>
      <TableCell className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => onDelete(s)}><Trash2 className="h-3.5 w-3.5" /></Button>
      </TableCell>
    </TableRow>
  );
}

// Sortable row component for Reunião Status
function SortableReuniaoRow({ s, index, onEdit, onDelete }: {
  s: ReuniaoStatus; index: number;
  onEdit: (s: ReuniaoStatus) => void; onDelete: (s: ReuniaoStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  return (
    <TableRow ref={setNodeRef} style={style}>
      <TableCell className="w-12 text-center">
        <div className="flex items-center gap-1">
          <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
            <GripVertical className="h-4 w-4" />
          </button>
          <span className="text-xs text-muted-foreground font-mono w-4">{index + 1}</span>
        </div>
      </TableCell>
      <TableCell className="font-medium">{s.label}</TableCell>
      <TableCell className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => onDelete(s)}><Trash2 className="h-3.5 w-3.5" /></Button>
      </TableCell>
    </TableRow>
  );
}

function LeadStatusTab() {
  const { data: statuses = [], isLoading } = useLeadStatuses();
  const { upsertLeadStatus, deleteLeadStatus, reorderLeadStatuses } = useAdminMutations();
  const [editing, setEditing] = useState<LeadStatus | null>(null);
  const [deleting, setDeleting] = useState<LeadStatus | null>(null);
  const [form, setForm] = useState({ status: "" });
  const [items, setItems] = useState<LeadStatus[]>([]);

  const sortedItems = useMemo(() => {
    const sorted = [...statuses].sort((a, b) => a.ordem - b.ordem);
    if (items.length === 0 && sorted.length > 0) setItems(sorted);
    return items.length > 0 ? items : sorted;
  }, [statuses]);

  useMemo(() => {
    if (statuses.length > 0) {
      setItems([...statuses].sort((a, b) => a.ordem - b.ordem));
    }
  }, [statuses]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const openNew = () => { setForm({ status: "" }); setEditing({ id: 0, status: "", ordem: 0 }); };
  const openEdit = (s: LeadStatus) => { setForm({ status: s.status }); setEditing(s); };

  const handleSave = async () => {
    if (!form.status.trim()) { toast.error("Nome obrigatório"); return; }
    await upsertLeadStatus({ p_id: editing?.id || undefined, p_status: form.status, p_ordem: editing?.id ? editing.ordem : sortedItems.length + 1 });
    toast.success("Status salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteLeadStatus(deleting.id); toast.success("Status excluído!"); setDeleting(null); }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sortedItems.findIndex(i => i.id === active.id);
    const newIndex = sortedItems.findIndex(i => i.id === over.id);
    const newItems = arrayMove(sortedItems, oldIndex, newIndex);
    setItems(newItems);
    await reorderLeadStatuses(newItems.map(i => i.id));
  };

  return (
    <>
      <div className="flex justify-end mb-3">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <SortableContext items={sortedItems.map(s => s.id)} strategy={verticalListSortingStrategy}>
                {sortedItems.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Nenhum status cadastrado.</TableCell></TableRow>
                ) : sortedItems.map((s, i) => (
                  <SortableLeadRow key={s.id} s={s} index={i} onEdit={openEdit} onDelete={setDeleting} />
                ))}
              </SortableContext>
            </TableBody>
          </Table>
        </DndContext>
      )}
      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar Status" : "Novo Status"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Nome do status" value={form.status} onChange={e => setForm({ status: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir status?</AlertDialogTitle><AlertDialogDescription>Isso não pode ser desfeito.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ReuniaoStatusTab() {
  const { data: statuses = [], isLoading } = useReuniaoStatuses();
  const { upsertReuniaoStatus, deleteReuniaoStatus, reorderReuniaoStatuses } = useAdminMutations();
  const [editing, setEditing] = useState<(ReuniaoStatus & { isNew?: boolean }) | null>(null);
  const [deleting, setDeleting] = useState<ReuniaoStatus | null>(null);
  const [form, setForm] = useState({ label: "" });
  const [items, setItems] = useState<ReuniaoStatus[]>([]);

  const sortedItems = useMemo(() => {
    const sorted = [...statuses].sort((a, b) => a.ordem - b.ordem);
    return items.length > 0 ? items : sorted;
  }, [statuses]);

  useMemo(() => {
    if (statuses.length > 0) {
      setItems([...statuses].sort((a, b) => a.ordem - b.ordem));
    }
  }, [statuses]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const openNew = () => { setForm({ label: "" }); setEditing({ id: 0, label: "", ordem: 0, isNew: true }); };
  const openEdit = (s: ReuniaoStatus) => { setForm({ label: s.label }); setEditing(s); };

  const handleSave = async () => {
    if (!form.label.trim()) { toast.error("Nome obrigatório"); return; }
    await upsertReuniaoStatus({ p_id: editing?.id || undefined, p_label: form.label, p_ordem: editing?.id ? editing.ordem : sortedItems.length + 1 });
    toast.success("Status salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteReuniaoStatus(deleting.id); toast.success("Status excluído!"); setDeleting(null); }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sortedItems.findIndex(i => i.id === active.id);
    const newIndex = sortedItems.findIndex(i => i.id === over.id);
    const newItems = arrayMove(sortedItems, oldIndex, newIndex);
    setItems(newItems);
    await reorderReuniaoStatuses(newItems.map(i => i.id));
  };

  return (
    <>
      <div className="flex justify-end mb-3">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Label</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <SortableContext items={sortedItems.map(s => s.id)} strategy={verticalListSortingStrategy}>
                {sortedItems.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Nenhum status cadastrado.</TableCell></TableRow>
                ) : sortedItems.map((s, i) => (
                  <SortableReuniaoRow key={s.id} s={s} index={i} onEdit={openEdit} onDelete={setDeleting} />
                ))}
              </SortableContext>
            </TableBody>
          </Table>
        </DndContext>
      )}
      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{(editing as any)?.isNew ? "Novo Status" : "Editar Status"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Label (ex: Agendada)" value={form.label} onChange={e => setForm({ label: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir status?</AlertDialogTitle><AlertDialogDescription>Isso não pode ser desfeito.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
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
          <TabsContent value="leads"><LeadStatusTab /></TabsContent>
          <TabsContent value="reunioes"><ReuniaoStatusTab /></TabsContent>
          <TabsContent value="wons"><WonStatusTab /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
