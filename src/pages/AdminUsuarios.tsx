import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAllUsuarios, useRoles, Usuario } from "@/hooks/useAdminData";
import { useAdminMutations } from "@/hooks/useAdminCrud";
import { useTimeMembros } from "@/hooks/useAdminData";
import { toast } from "sonner";
import DefaultPermissoesModal from "@/components/configuracoes/DefaultPermissoesModal";

export default function AdminUsuarios() {
  const navigate = useNavigate();
  const { data: usuarios = [], isLoading } = useAllUsuarios();
  const { data: roles = [] } = useRoles();
  const { upsertUsuario, deleteUsuario } = useAdminMutations();
  const { data: membros = [] } = useTimeMembros();
  const [editing, setEditing] = useState<Usuario | null>(null);
  const [deleting, setDeleting] = useState<Usuario | null>(null);
  const [permTarget, setPermTarget] = useState<Usuario | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ nome: "", email: "", role_id: "", ativo: true });

  const filtered = usuarios.filter(u => !search || u.nome.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));

  const openNew = () => { setForm({ nome: "", email: "", role_id: "", ativo: true }); setEditing({ id: 0, nome: "", email: "", foto_url: "", role_id: null, role_nome: "", ativo: true }); };
  const openEdit = (u: Usuario) => { setForm({ nome: u.nome, email: u.email, role_id: u.role_id ? String(u.role_id) : "", ativo: u.ativo }); setEditing(u); };

  const handleSave = async () => {
    if (!form.nome.trim() || !form.email.trim()) { toast.error("Nome e email obrigatórios"); return; }
    await upsertUsuario({ p_id: editing?.id || undefined, p_nome: form.nome, p_email: form.email, p_role_id: form.role_id ? Number(form.role_id) : null, p_ativo: form.ativo });
    toast.success("Usuário salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteUsuario(deleting.id); toast.success("Usuário desativado!"); setDeleting(null); }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Usuários" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
        actions={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Adicionar Usuário</Button>}
      >
        <Input placeholder="Buscar usuário..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm h-9" />
      </SubviewHeader>

      <div className="flex-1 min-h-0 overflow-y-auto mt-3">
        {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>Usuário</TableHead><TableHead>Função</TableHead><TableHead>Status</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Nenhum usuário encontrado.</TableCell></TableRow>
              ) : filtered.map(u => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={u.foto_url} />
                        <AvatarFallback className="text-xs">{u.nome.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div><p className="text-sm font-medium">{u.nome}</p><p className="text-xs text-muted-foreground">{u.email}</p></div>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{u.role_nome || "—"}</Badge></TableCell>
                  <TableCell><Badge variant={u.ativo ? "default" : "secondary"} className="text-xs">{u.ativo ? "Ativo" : "Inativo"}</Badge></TableCell>
                  <TableCell className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(u)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPermTarget(u)} title="Permissões"><Shield className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleting(u)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar Usuário" : "Novo Usuário"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Nome" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
            <Input placeholder="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            <Select value={form.role_id} onValueChange={v => setForm(f => ({ ...f, role_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Selecionar função" /></SelectTrigger>
              <SelectContent>
                {roles.map(r => <SelectItem key={r.id} value={String(r.id)}>{r.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Switch checked={form.ativo} onCheckedChange={v => setForm(f => ({ ...f, ativo: v }))} />
              <span className="text-sm">Ativo</span>
            </div>
          </div>
          <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Desativar usuário?</AlertDialogTitle><AlertDialogDescription>O usuário será marcado como inativo.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Desativar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {permTarget && (
        <DefaultPermissoesModal
          open={!!permTarget}
          onOpenChange={o => !o && setPermTarget(null)}
          entityType="usuario"
          entityId={permTarget.id}
          entityName={permTarget.nome}
          userRoleId={permTarget.role_id}
          userTimeIds={membros.filter(m => m.usuario_id === permTarget.id).map(m => m.time_id)}
        />
      )}
    </div>
  );
}
