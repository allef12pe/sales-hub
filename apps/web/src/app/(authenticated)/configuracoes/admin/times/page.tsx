"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, Users, UsersRound } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { Badge } from "@/shared/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/shared/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  useAdminFuncoes,
  useAdminUsuarios,
  useAssignUsuariosToTime,
  useCreateTime,
  useDeleteTime,
  useRemoveUsuariosFromTime,
  useTimeMembros,
  useTimesAdmin,
  useUpdateTime,
} from "@/features/configuracoes";
import type { CreateTime, TimeAdmin, UpdateTime } from "@sales-hub/contracts";

// ── Helpers ───────────────────────────────────────────────────────────────

function getApiErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message: unknown }).message;
    if (typeof msg === "string") return msg;
  }
  return "Erro desconhecido";
}

// ── Form state ────────────────────────────────────────────────────────────

interface FormState {
  nome: string;
  nutshellId: string;
}

function defaultForm(): FormState {
  return { nome: "", nutshellId: "" };
}

function fromTime(t: TimeAdmin): FormState {
  return { nome: t.nome ?? "", nutshellId: t.nutshellId ?? "" };
}

// ── Dialog ────────────────────────────────────────────────────────────────

function TimeDialog({
  open,
  onOpenChange,
  editing,
  onSubmit,
  busy,
  errorMsg,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: TimeAdmin | null;
  onSubmit: (data: FormState) => void;
  busy: boolean;
  errorMsg: string | null;
}) {
  const [form, setForm] = useState<FormState>(defaultForm);

  useEffect(() => {
    if (open) setForm(editing ? fromTime(editing) : defaultForm());
  }, [open, editing]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const canSubmit = form.nome.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-primary" />
            {editing ? "Editar Time" : "Novo Time"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Nome *</label>
            <Input
              value={form.nome}
              onChange={(e) => update("nome", e.target.value)}
              placeholder="Ex: Time Alpha"
              className="h-9 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Nutshell ID <span className="text-muted-foreground/70 font-normal">(opcional)</span>
            </label>
            <Input
              type="number"
              value={form.nutshellId}
              onChange={(e) => update("nutshellId", e.target.value)}
              placeholder="ID do time correspondente no Nutshell"
              className="h-9 text-sm"
            />
          </div>

          {errorMsg ? (
            <div className="text-xs text-destructive p-2 bg-destructive/10 rounded-md border border-destructive/30">
              {errorMsg}
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" size="sm">Cancelar</Button>
          </DialogClose>
          <Button size="sm" disabled={!canSubmit || busy} onClick={() => onSubmit(form)}>
            {busy ? "Salvando…" : editing ? "Salvar alterações" : "Criar time"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Atribuição em massa Dialog ────────────────────────────────────────────

function BulkAssignDialog({
  open,
  onOpenChange,
  times,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  times: TimeAdmin[];
}) {
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [timeId, setTimeId] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filterAtivo, setFilterAtivo] = useState<"" | "true" | "false">("true");
  const [filterRole, setFilterRole] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const { data: usuariosData, isLoading: loadingUsuarios } = useAdminUsuarios();
  const { data: funcoesData } = useAdminFuncoes();
  const { data: membrosData } = useTimeMembros(mode === "remove" ? timeId || null : null);
  const assignMut = useAssignUsuariosToTime();
  const removeMut = useRemoveUsuariosFromTime();

  useEffect(() => {
    if (open) {
      setMode("add");
      setTimeId("");
      setSelectedUserIds([]);
      setSearch("");
      setFilterAtivo("true");
      setFilterRole("");
      setErrorMsg(null);
      setResultMsg(null);
    }
  }, [open]);

  // Trocar modo ou trocar time → limpa seleção
  useEffect(() => {
    setSelectedUserIds([]);
    setResultMsg(null);
    setErrorMsg(null);
  }, [mode, timeId]);

  const memberSet = useMemo(
    () => new Set(membrosData?.usuarioIds ?? []),
    [membrosData],
  );

  const usuarios = usuariosData?.data ?? [];
  const filteredUsuarios = useMemo(() => {
    const q = search.toLowerCase().trim();
    return usuarios.filter((u) => {
      // Modo remover: lista APENAS membros atuais do time selecionado
      if (mode === "remove" && timeId !== "" && !memberSet.has(u.id)) return false;
      if (filterAtivo === "true" && !u.ativo) return false;
      if (filterAtivo === "false" && u.ativo) return false;
      if (filterRole && (u.roleNome ?? "") !== filterRole) return false;
      if (q && !(u.nome ?? "").toLowerCase().includes(q) && !(u.email ?? "").toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [usuarios, search, filterAtivo, filterRole, mode, timeId, memberSet]);

  const allFilteredSelected = filteredUsuarios.length > 0 && filteredUsuarios.every((u) => selectedUserIds.includes(u.id));
  const toggleAll = () => {
    if (allFilteredSelected) {
      setSelectedUserIds((prev) => prev.filter((id) => !filteredUsuarios.some((u) => u.id === id)));
    } else {
      setSelectedUserIds((prev) => [...new Set([...prev, ...filteredUsuarios.map((u) => u.id)])]);
    }
  };
  const toggleOne = (id: string) => {
    setSelectedUserIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const isPending = assignMut.isPending || removeMut.isPending;
  const canSubmit = timeId !== "" && selectedUserIds.length > 0 && !isPending;
  const submitHint =
    timeId === "" && selectedUserIds.length === 0
      ? "Selecione um time e ao menos um usuário"
      : timeId === ""
        ? "Selecione um time"
        : selectedUserIds.length === 0
          ? mode === "add"
            ? "Selecione ao menos um usuário"
            : "Selecione ao menos um membro pra remover"
          : null;

  const handleSubmit = async () => {
    setErrorMsg(null);
    setResultMsg(null);
    try {
      if (mode === "add") {
        const r = await assignMut.mutateAsync({ timeId, usuarioIds: selectedUserIds });
        const parts: string[] = [];
        parts.push(`${r.inseridos} inserido${r.inseridos !== 1 ? "s" : ""}`);
        if (r.jaExistiam > 0) parts.push(`${r.jaExistiam} já estava${r.jaExistiam !== 1 ? "m" : ""} no time`);
        if (r.naoEncontrados > 0) parts.push(`${r.naoEncontrados} não encontrado${r.naoEncontrados !== 1 ? "s" : ""}`);
        setResultMsg(parts.join(" · "));
      } else {
        const r = await removeMut.mutateAsync({ timeId, usuarioIds: selectedUserIds });
        const parts: string[] = [];
        parts.push(`${r.removidos} removido${r.removidos !== 1 ? "s" : ""}`);
        if (r.naoEramMembros > 0) parts.push(`${r.naoEramMembros} não era${r.naoEramMembros !== 1 ? "m" : ""} membro`);
        setResultMsg(parts.join(" · "));
      }
      setSelectedUserIds([]);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <UsersRound className="h-4 w-4 text-primary" />
            Atribuição em massa
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 flex-1 overflow-y-auto">
          {/* Modo: Inserir / Remover */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Operação</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("add")}
                className={`px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                  mode === "add"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/40 text-muted-foreground hover:bg-muted/30"
                }`}
              >
                Inserir no time
              </button>
              <button
                type="button"
                onClick={() => setMode("remove")}
                className={`px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                  mode === "remove"
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-border/40 text-muted-foreground hover:bg-muted/30"
                }`}
              >
                Remover do time
              </button>
            </div>
          </div>

          {/* Time alvo */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Time *{timeId === "" ? <span className="ml-1.5 text-amber-600">(obrigatório)</span> : null}
            </label>
            <select
              value={timeId}
              onChange={(e) => setTimeId(e.target.value)}
              className={`w-full h-9 px-2 text-sm rounded-md border bg-background ${
                timeId === "" ? "border-amber-500/60 ring-1 ring-amber-500/20" : "border-border/40"
              }`}
            >
              <option value="">Selecione um time…</option>
              {times.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome ?? `Time #${t.id}`} ({t.membrosCount} {t.membrosCount === 1 ? "membro" : "membros"})
                </option>
              ))}
            </select>
          </div>

          {/* Filtros + busca + lista */}
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Status</label>
                <select
                  value={filterAtivo}
                  onChange={(e) => setFilterAtivo(e.target.value as "" | "true" | "false")}
                  className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
                >
                  <option value="">Todos</option>
                  <option value="true">Ativos</option>
                  <option value="false">Inativos</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Role</label>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
                >
                  <option value="">Todas</option>
                  {(funcoesData?.data ?? []).map((f) => (
                    <option key={f.id} value={f.nome}>{f.nome}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nome ou email…"
                className="h-8 text-xs flex-1"
              />
              <button
                type="button"
                onClick={toggleAll}
                disabled={filteredUsuarios.length === 0}
                className="text-[11px] text-primary hover:underline font-medium disabled:opacity-50"
              >
                {allFilteredSelected ? "Desmarcar todos" : "Marcar todos"}
              </button>
            </div>

            <div className="border border-border/40 rounded-md bg-background">
              {loadingUsuarios ? (
                <p className="text-xs text-muted-foreground p-3">Carregando usuários…</p>
              ) : mode === "remove" && timeId === "" ? (
                <p className="text-xs text-muted-foreground p-3">Selecione um time para listar seus membros.</p>
              ) : filteredUsuarios.length === 0 ? (
                <p className="text-xs text-muted-foreground p-3">
                  {mode === "remove"
                    ? "Este time não tem membros (ou nenhum bate com os filtros)."
                    : "Nenhum usuário encontrado."}
                </p>
              ) : (
                filteredUsuarios.map((u) => (
                  <label
                    key={u.id}
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted/40 cursor-pointer border-b border-border/20 last:border-0"
                  >
                    <input
                      type="checkbox"
                      checked={selectedUserIds.includes(u.id)}
                      onChange={() => toggleOne(u.id)}
                      className="h-4 w-4"
                    />
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="truncate">
                        {u.nome ?? `#${u.id}`}
                        {!u.ativo ? <span className="ml-1.5 text-[9px] text-muted-foreground">(inativo)</span> : null}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate">
                        {u.email ?? "—"}
                        {u.roleNome ? ` · ${u.roleNome}` : ""}
                      </span>
                    </div>
                  </label>
                ))
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {selectedUserIds.length} selecionado{selectedUserIds.length !== 1 ? "s" : ""}
              {filteredUsuarios.length !== usuarios.length ? ` · ${filteredUsuarios.length} visíveis (filtro)` : ""}
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-border/30 pt-3 mt-2">
          <div className="text-[11px] sm:mr-auto min-h-[1.25rem] flex-1 truncate">
            {errorMsg ? (
              <span className="text-destructive font-medium">⚠ {errorMsg}</span>
            ) : resultMsg ? (
              <span className="text-emerald-600 font-medium">✓ {resultMsg}</span>
            ) : submitHint ? (
              <span className="text-amber-600">{submitHint}</span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <DialogClose asChild>
              <Button variant="ghost" size="sm">Fechar</Button>
            </DialogClose>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={handleSubmit}
              variant={mode === "remove" ? "destructive" : "default"}
            >
              {isPending
                ? mode === "add" ? "Atribuindo…" : "Removendo…"
                : mode === "add"
                  ? `Atribuir ${selectedUserIds.length} usuário${selectedUserIds.length !== 1 ? "s" : ""}`
                  : `Remover ${selectedUserIds.length} usuário${selectedUserIds.length !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default function AdminTimesPage() {
  const { data, isLoading, isError, error } = useTimesAdmin();
  const createMut = useCreateTime();
  const updateMut = useUpdateTime();
  const deleteMut = useDeleteTime();

  // Filtros
  const [filterNome, setFilterNome] = useState("");
  const [filterId, setFilterId] = useState("");
  const [filterNutshellId, setFilterNutshellId] = useState("");
  const [filterComMembros, setFilterComMembros] = useState<"" | "sim" | "nao">("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState<TimeAdmin | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const list = data ?? [];
    return list.filter((t) => {
      if (filterNome && !(t.nome ?? "").toLowerCase().includes(filterNome.toLowerCase().trim())) return false;
      if (filterId && !t.id.includes(filterId.trim())) return false;
      if (filterNutshellId && !(t.nutshellId ?? "").includes(filterNutshellId.trim())) return false;
      if (filterComMembros === "sim" && t.membrosCount === 0) return false;
      if (filterComMembros === "nao" && t.membrosCount > 0) return false;
      return true;
    });
  }, [data, filterNome, filterId, filterNutshellId, filterComMembros]);

  const hasActiveFilter =
    filterNome !== "" || filterId !== "" || filterNutshellId !== "" || filterComMembros !== "";

  const clearFilters = () => {
    setFilterNome("");
    setFilterId("");
    setFilterNutshellId("");
    setFilterComMembros("");
  };

  const openNew = () => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  };
  const openEdit = (t: TimeAdmin) => {
    setEditing(t);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (form: FormState) => {
    setFormError(null);
    try {
      const nutshellId = form.nutshellId.trim() === "" ? null : form.nutshellId.trim();
      if (editing) {
        const payload: UpdateTime = { nome: form.nome.trim(), nutshellId };
        await updateMut.mutateAsync({ id: editing.id, data: payload });
      } else {
        const payload: CreateTime = { nome: form.nome.trim(), nutshellId };
        await createMut.mutateAsync(payload);
      }
      setDialogOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (t: TimeAdmin) => {
    let force = false;
    if (t.membrosCount > 0) {
      const confirmed = window.confirm(
        `Time "${t.nome ?? t.id}" tem ${t.membrosCount} membro(s). Deseja remover mesmo assim?\n\nOs vínculos com colaboradores serão apagados (os colaboradores em si NÃO serão deletados).`,
      );
      if (!confirmed) return;
      force = true;
    } else {
      const confirmed = window.confirm(`Excluir time "${t.nome ?? t.id}"?`);
      if (!confirmed) return;
    }

    try {
      await deleteMut.mutateAsync({ id: t.id, force });
    } catch (err) {
      window.alert(`Erro ao excluir: ${getApiErrorMessage(err)}`);
    }
  };

  const submitBusy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Times / Grupos</h2>
          <p className="text-sm text-muted-foreground">
            Crie e gerencie os times comerciais.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-2" onClick={() => setBulkOpen(true)}>
            <UsersRound className="h-3.5 w-3.5" />
            Atribuição em massa
          </Button>
          <Button size="sm" className="gap-2" onClick={openNew}>
            <Plus className="h-3.5 w-3.5" />
            Novo Time
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card className="border-border/30">
        <CardContent className="p-3 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Nome</label>
              <Input
                value={filterNome}
                onChange={(e) => setFilterNome(e.target.value)}
                placeholder="Buscar nome…"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">ID</label>
              <Input
                value={filterId}
                onChange={(e) => setFilterId(e.target.value)}
                placeholder="ID interno"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">ID Nutshell</label>
              <Input
                value={filterNutshellId}
                onChange={(e) => setFilterNutshellId(e.target.value)}
                placeholder="Nutshell ID"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Membros</label>
              <select
                value={filterComMembros}
                onChange={(e) => setFilterComMembros(e.target.value as "" | "sim" | "nao")}
                className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
              >
                <option value="">Todos</option>
                <option value="sim">Com membros</option>
                <option value="nao">Sem membros</option>
              </select>
            </div>
          </div>
          {hasActiveFilter ? (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{filtered.length} de {(data ?? []).length} times</span>
              <button onClick={clearFilters} className="text-primary hover:underline font-medium">
                Limpar filtros
              </button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card className="border-border/30">
        <CardContent className="p-0">
          {isError ? (
            <p className="text-sm text-destructive p-4">
              Erro ao carregar times: {error instanceof Error ? error.message : "desconhecido"}
            </p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">ID</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Nome</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Nutshell ID</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3 text-right">Membros</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3 w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5} className="px-3 py-2">
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">
                    Nenhum time encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((t) => (
                  <TableRow key={t.id} className="border-border/20 hover:bg-muted/10">
                    <TableCell className="text-xs px-3 py-2 text-muted-foreground">{t.id}</TableCell>
                    <TableCell className="text-xs px-3 py-2 font-medium">
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-primary" />
                        {t.nome ?? "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs px-3 py-2">
                      {t.nutshellId ? (
                        <Badge variant="outline" className="text-[10px]">#{t.nutshellId}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs px-3 py-2 text-right">
                      <Badge variant={t.membrosCount > 0 ? "default" : "outline"} className="text-[10px]">
                        {t.membrosCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Editar" onClick={() => openEdit(t)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          title="Excluir"
                          onClick={() => handleDelete(t)}
                          disabled={deleteMut.isPending}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <TimeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSubmit={handleSubmit}
        busy={submitBusy}
        errorMsg={formError}
      />

      <BulkAssignDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        times={data ?? []}
      />
    </div>
  );
}
