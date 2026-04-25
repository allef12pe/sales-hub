import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTimes, useTimeMembros, useAllUsuarios, Time } from "@/hooks/useAdminData";
import { useAdminMutations } from "@/hooks/useAdminCrud";
import { toast } from "sonner";
import DefaultPermissoesModal from "@/components/configuracoes/DefaultPermissoesModal";

export default function AdminTimes() {
  const navigate = useNavigate();
  const { data: times = [], isLoading } = useTimes();
  const { data: membros = [] } = useTimeMembros();
  const { data: usuarios = [] } = useAllUsuarios();
  const { upsertTime, deleteTime, setTimeMembros } = useAdminMutations();

  const [editing, setEditing] = useState<Time | null>(null);
  const [deleting, setDeleting] = useState<Time | null>(null);
  const [permTarget, setPermTarget] = useState<Time | null>(null);
  const [form, setForm] = useState({ nome: "", nutshell_id: "" });
  const [selMembros, setSelMembros] = useState<Set<number>>(new Set());

  const membrosMap = useMemo(() => {
    const m: Record<number, number[]> = {};
    membros.forEach(tm => { if (!m[tm.time_id]) m[tm.time_id] = []; m[tm.time_id].push(tm.usuario_id); });
    return m;
  }, [membros]);

  const activeUsuarios = useMemo(() => usuarios.filter(u => u.ativo), [usuarios]);

  const openNew = () => {
    setForm({ nome: "", nutshell_id: "" });
    setSelMembros(new Set());
    setEditing({ id: 0, nome: "", nutshell_id: null });
  };

  const openEdit = (t: Time) => {
    setForm({ nome: t.nome, nutshell_id: t.nutshell_id ? String(t.nutshell_id) : "" });
    setSelMembros(new Set(membrosMap[t.id] ?? []));
    setEditing(t);
  };

  const handleSave = async () => {
    if (!form.nome.trim()) { toast.error("Nome obrigatório"); return; }
    const timeId = await upsertTime({ p_id: editing?.id || undefined, p_nome: form.nome, p_nutshell_id: form.nutshell_id ? Number(form.nutshell_id) : null });
    if (timeId) await setTimeMembros(timeId, Array.from(selMembros));
    toast.success("Time salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteTime(deleting.id); toast.success("Time excluído!"); setDeleting(null); }
  };

  const toggleMembro = (id: number) => {
    setSelMembros(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Times" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
        actions={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Novo Time</Button>}
      />

      <div className="flex-1 min-h-0 overflow-y-auto mt-3">
        {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Nutshell ID</TableHead><TableHead>Membros</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
            <TableBody>
              {times.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Nenhum time.</TableCell></TableRow>
              ) : times.map(t => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.nome}</TableCell>
                  <TableCell className="text-muted-foreground">{t.nutshell_id ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(membrosMap[t.id] ?? []).map(uid => {
                        const u = usuarios.find(u => u.id === uid);
                        return <Badge key={uid} variant="outline" className="text-xs">{u?.nome ?? uid}</Badge>;
                      })}
                      {!(membrosMap[t.id]?.length) && <span className="text-xs text-muted-foreground">Nenhum</span>}
                    </div>
                  </TableCell>
                  <TableCell className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPermTarget(t)} title="Permissões padrão"><Shield className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleting(t)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar Time" : "Novo Time"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Nome do time" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
            <Input placeholder="Nutshell ID (opcional)" type="number" value={form.nutshell_id} onChange={e => setForm(f => ({ ...f, nutshell_id: e.target.value }))} />
            <div>
              <p className="text-sm font-medium mb-2">Membros</p>
              <ScrollArea className="h-48 border rounded-md p-2">
                {activeUsuarios.map(u => (
                  <label key={u.id} className="flex items-center gap-2 py-1.5 px-1 hover:bg-muted/30 rounded cursor-pointer">
                    <Checkbox checked={selMembros.has(u.id)} onCheckedChange={() => toggleMembro(u.id)} />
                    <span className="text-sm">{u.nome}</span>
                    <span className="text-xs text-muted-foreground ml-auto">{u.role_nome}</span>
                  </label>
                ))}
              </ScrollArea>
            </div>
          </div>
          <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir time?</AlertDialogTitle><AlertDialogDescription>Todos os membros serão removidos do time.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {permTarget && (
        <DefaultPermissoesModal
          open={!!permTarget}
          onOpenChange={o => !o && setPermTarget(null)}
          entityType="time"
          entityId={permTarget.id}
          entityName={permTarget.nome}
        />
      )}
    </div>
  );
}
