import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useLeadStatuses, useReuniaoStatuses, useAdminMutations, LeadStatus, ReuniaoStatus } from "@/hooks/useAdminCrud";
import { toast } from "sonner";

function LeadStatusTab() {
  const { data: statuses = [], isLoading } = useLeadStatuses();
  const { upsertLeadStatus, deleteLeadStatus } = useAdminMutations();
  const [editing, setEditing] = useState<LeadStatus | null>(null);
  const [deleting, setDeleting] = useState<LeadStatus | null>(null);
  const [form, setForm] = useState({ status: "", ordem: 0 });

  const openNew = () => { setForm({ status: "", ordem: statuses.length }); setEditing({ id: 0, status: "", ordem: 0 }); };
  const openEdit = (s: LeadStatus) => { setForm({ status: s.status, ordem: s.ordem }); setEditing(s); };

  const handleSave = async () => {
    if (!form.status.trim()) { toast.error("Nome obrigatório"); return; }
    await upsertLeadStatus({ p_id: editing?.id || undefined, p_status: form.status, p_ordem: form.ordem });
    toast.success("Status salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteLeadStatus(deleting.id); toast.success("Status excluído!"); setDeleting(null); }
  };

  return (
    <>
      <div className="flex justify-end mb-3">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>Status</TableHead><TableHead className="w-24">Ordem</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {statuses.length === 0 ? (
              <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Nenhum status cadastrado.</TableCell></TableRow>
            ) : statuses.map(s => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.status}</TableCell>
                <TableCell>{s.ordem}</TableCell>
                <TableCell className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleting(s)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar Status" : "Novo Status"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Nome do status" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} />
            <Input type="number" placeholder="Ordem" value={form.ordem} onChange={e => setForm(f => ({ ...f, ordem: Number(e.target.value) }))} />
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
  const { upsertReuniaoStatus, deleteReuniaoStatus } = useAdminMutations();
  const [editing, setEditing] = useState<(ReuniaoStatus & { isNew?: boolean }) | null>(null);
  const [deleting, setDeleting] = useState<ReuniaoStatus | null>(null);
  const [form, setForm] = useState({ chave: "", label: "", ordem: 0 });

  const openNew = () => { setForm({ chave: "", label: "", ordem: statuses.length }); setEditing({ chave: "", label: "", ordem: 0, isNew: true }); };
  const openEdit = (s: ReuniaoStatus) => { setForm({ chave: s.chave, label: s.label, ordem: s.ordem }); setEditing(s); };

  const handleSave = async () => {
    if (!form.chave.trim() || !form.label.trim()) { toast.error("Chave e nome obrigatórios"); return; }
    await upsertReuniaoStatus({ p_chave: form.chave, p_label: form.label, p_ordem: form.ordem, p_is_new: !!(editing as any)?.isNew });
    toast.success("Status salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteReuniaoStatus(deleting.chave); toast.success("Status excluído!"); setDeleting(null); }
  };

  return (
    <>
      <div className="flex justify-end mb-3">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>Chave</TableHead><TableHead>Label</TableHead><TableHead className="w-24">Ordem</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {statuses.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Nenhum status cadastrado.</TableCell></TableRow>
            ) : statuses.map(s => (
              <TableRow key={s.chave}>
                <TableCell className="font-mono text-xs">{s.chave}</TableCell>
                <TableCell className="font-medium">{s.label}</TableCell>
                <TableCell>{s.ordem}</TableCell>
                <TableCell className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleting(s)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{(editing as any)?.isNew ? "Novo Status" : "Editar Status"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Chave (ex: agendada)" value={form.chave} onChange={e => setForm(f => ({ ...f, chave: e.target.value }))} disabled={!(editing as any)?.isNew} />
            <Input placeholder="Label (ex: Agendada)" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
            <Input type="number" placeholder="Ordem" value={form.ordem} onChange={e => setForm(f => ({ ...f, ordem: Number(e.target.value) }))} />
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
    <div className="flex flex-col h-full">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Funil" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
      >
        <Tabs defaultValue="leads" className="w-full">
          <TabsList>
            <TabsTrigger value="leads">Status de Lead</TabsTrigger>
            <TabsTrigger value="reunioes">Status de Reunião</TabsTrigger>
          </TabsList>
          <TabsContent value="leads"><LeadStatusTab /></TabsContent>
          <TabsContent value="reunioes"><ReuniaoStatusTab /></TabsContent>
        </Tabs>
      </SubviewHeader>
    </div>
  );
}
