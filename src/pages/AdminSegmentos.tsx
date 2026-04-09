import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useSegmentos, Segmento } from "@/hooks/useAdminData";
import { useAdminMutations, useEntidadeAtributos, useSegmentoDetalhes, SegmentoGrupo } from "@/hooks/useAdminCrud";
import SegmentoConditionBuilder from "@/components/configuracoes/SegmentoConditionBuilder";
import { toast } from "sonner";

export default function AdminSegmentos() {
  const navigate = useNavigate();
  const { data: segmentos = [], isLoading } = useSegmentos();
  const { upsertSegmentoCompleto, deleteSegmento } = useAdminMutations();
  const [editing, setEditing] = useState<Segmento | null>(null);
  const [deleting, setDeleting] = useState<Segmento | null>(null);
  const [form, setForm] = useState({ nome: "", descricao: "", entidade_tipo: "lead", ativo: true });
  const [grupos, setGrupos] = useState<SegmentoGrupo[]>([]);
  const [loadingDetalhes, setLoadingDetalhes] = useState(false);

  // Fetch atributos for selected entity type
  const { data: atributos = [] } = useEntidadeAtributos(form.entidade_tipo);

  // Fetch detalhes when editing existing segment
  const { data: detalhes, isFetching: fetchingDetalhes } = useSegmentoDetalhes(
    editing && editing.id > 0 ? editing.id : null
  );

  // Load detalhes into form when available
  useEffect(() => {
    if (detalhes && editing && editing.id > 0) {
      setGrupos(detalhes.grupos || []);
      setLoadingDetalhes(false);
    }
  }, [detalhes, editing]);

  const openNew = () => {
    setForm({ nome: "", descricao: "", entidade_tipo: "lead", ativo: true });
    setGrupos([{ ordem: 0, condicoes: [{ atributo_id: 0, operador: "=", valor: "" }] }]);
    setEditing({ id: 0, nome: "", descricao: null, entidade_tipo: "lead", ativo: true });
  };

  const openEdit = (s: Segmento) => {
    setForm({ nome: s.nome, descricao: s.descricao ?? "", entidade_tipo: s.entidade_tipo, ativo: s.ativo });
    setGrupos([]);
    setLoadingDetalhes(true);
    setEditing(s);
  };

  const handleSave = async () => {
    if (!form.nome.trim()) { toast.error("Nome obrigatório"); return; }
    // Filter out empty conditions
    const cleanGrupos = grupos
      .map(g => ({
        ...g,
        condicoes: g.condicoes.filter(c => c.atributo_id > 0),
      }))
      .filter(g => g.condicoes.length > 0);

    await upsertSegmentoCompleto({
      p_id: editing?.id || undefined,
      p_nome: form.nome,
      p_descricao: form.descricao,
      p_entidade_tipo: form.entidade_tipo,
      p_ativo: form.ativo,
      p_grupos: cleanGrupos,
    });
    toast.success("Segmento salvo!");
    setEditing(null);
  };

  const handleDelete = async () => {
    if (deleting) { await deleteSegmento(deleting.id); toast.success("Segmento excluído!"); setDeleting(null); }
  };

  return (
    <div className="flex flex-col h-full">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Segmentos" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
        actions={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Novo Segmento</Button>}
      />
      <div className="flex-1 overflow-y-auto mt-3">
        {isLoading ? <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Tipo</TableHead><TableHead>Status</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
            <TableBody>
              {segmentos.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Nenhum segmento.</TableCell></TableRow>
              ) : segmentos.map(s => (
                <TableRow key={s.id}>
                  <TableCell><p className="font-medium">{s.nome}</p>{s.descricao && <p className="text-xs text-muted-foreground">{s.descricao}</p>}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{s.entidade_tipo}</Badge></TableCell>
                  <TableCell><Badge variant={s.ativo ? "default" : "secondary"} className="text-xs">{s.ativo ? "Ativo" : "Inativo"}</Badge></TableCell>
                  <TableCell className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleting(s)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar Segmento" : "Novo Segmento"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Nome" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
              <Select value={form.entidade_tipo} onValueChange={v => setForm(f => ({ ...f, entidade_tipo: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="reuniao">Reunião</SelectItem>
                  <SelectItem value="won">Won</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input placeholder="Descrição (ex: Leads com faturamento > 50k)" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} />
            <div className="flex items-center gap-2">
              <Switch checked={form.ativo} onCheckedChange={v => setForm(f => ({ ...f, ativo: v }))} />
              <span className="text-sm">Ativo</span>
            </div>

            <div>
              <h4 className="text-sm font-medium mb-2">Condições</h4>
              {(loadingDetalhes || fetchingDetalhes) ? (
                <p className="text-sm text-muted-foreground py-4">Carregando condições...</p>
              ) : (
                <SegmentoConditionBuilder
                  grupos={grupos}
                  atributos={atributos}
                  onChange={setGrupos}
                />
              )}
            </div>
          </div>
          <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir segmento?</AlertDialogTitle><AlertDialogDescription>Isso não pode ser desfeito.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
