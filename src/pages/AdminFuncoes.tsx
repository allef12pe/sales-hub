import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useRoles, useAllUsuarios, Role } from "@/hooks/useAdminData";
import { useAdminMutations } from "@/hooks/useAdminCrud";
import { toast } from "sonner";
import DefaultPermissoesModal from "@/components/configuracoes/DefaultPermissoesModal";

export default function AdminFuncoes() {
  const navigate = useNavigate();
  const { data: roles = [], isLoading } = useRoles();
  const { data: usuarios = [] } = useAllUsuarios();
  const { upsertRole, deleteRole } = useAdminMutations();

  const [editing, setEditing] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const [permTarget, setPermTarget] = useState<Role | null>(null);
  const [form, setForm] = useState({ nome: "" });

  const usuariosByRole = useMemo(() => {
    const m: Record<number, typeof usuarios> = {};
    usuarios.forEach(u => {
      if (u.role_id) {
        if (!m[u.role_id]) m[u.role_id] = [];
        m[u.role_id].push(u);
      }
    });
    return m;
  }, [usuarios]);

  const openNew = () => {
    setForm({ nome: "" });
    setEditing({ id: 0, nome: "" });
  };

  const openEdit = (r: Role) => {
    setForm({ nome: r.nome });
    setEditing(r);
  };

  const handleSave = async () => {
    if (!form.nome.trim()) { toast.error("Nome obrigatório"); return; }
    await upsertRole({ p_id: editing?.id || undefined, p_nome: form.nome });
    toast.success("Função salva!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) {
      await deleteRole(deleting.id);
      toast.success("Função excluída!");
      setDeleting(null);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Funções" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
        actions={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Nova Função</Button>}
      />

      <div className="flex-1 min-h-0 overflow-y-auto mt-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Função</TableHead>
                <TableHead>Usuários</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">Nenhuma função encontrada.</TableCell>
                </TableRow>
              ) : roles.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nome}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(usuariosByRole[r.id] ?? []).map(u => (
                        <Badge key={u.id} variant="outline" className="text-xs">{u.nome}</Badge>
                      ))}
                      {!(usuariosByRole[r.id]?.length) && <span className="text-xs text-muted-foreground">Nenhum</span>}
                    </div>
                  </TableCell>
                  <TableCell className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(r)} title="Editar">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPermTarget(r)} title="Permissões padrão">
                      <Shield className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleting(r)} title="Excluir">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar Função" : "Nova Função"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Nome da função" value={form.nome} onChange={e => setForm({ nome: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir função?</AlertDialogTitle>
            <AlertDialogDescription>Usuários com esta função terão a função removida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {permTarget && (
        <DefaultPermissoesModal
          open={!!permTarget}
          onOpenChange={o => !o && setPermTarget(null)}
          entityType="role"
          entityId={permTarget.id}
          entityName={permTarget.nome}
        />
      )}
    </div>
  );
}
