"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Download, Pencil, Plus, RefreshCw, Search, Trash2, Upload, UserPlus } from "lucide-react";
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
  useAdminTimes,
  useColaboradores,
  useCreateColaborador,
  useDeleteColaborador,
  useExportColaborador,
  useImportColaborador,
  useNutshellLookup,
  useUpdateColaborador,
} from "@/features/configuracoes";
import type {
  Colaborador,
  CreateColaborador,
  ImportColaborador,
  UpdateColaborador,
} from "@sales-hub/contracts";

// ── Helpers ───────────────────────────────────────────────────────────────

function getApiErrorCode(err: unknown): string | null {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code: unknown }).code;
    if (typeof code === "string") return code;
  }
  return null;
}

function getApiErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message: unknown }).message;
    if (typeof msg === "string") return msg;
  }
  return "Erro desconhecido";
}

// ── Critical Error Modal (require 2 confirms) ─────────────────────────────

function CriticalErrorDialog({
  open,
  onClose,
  title,
  message,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
}) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (open) setStep(0);
  }, [open]);
  const close = () => {
    if (step === 0) setStep(1);
    else onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="py-3 space-y-3">
          <p className="text-sm">{message}</p>
          {step === 0 ? (
            <p className="text-xs text-muted-foreground">
              Esta mensagem é importante. Clique em <strong>Entendi</strong> para confirmar.
            </p>
          ) : (
            <p className="text-xs text-amber-600 font-medium">
              Confirme novamente para fechar.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="destructive" size="sm" onClick={close}>
            {step === 0 ? "Entendi" : "Confirmar e fechar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Form state ────────────────────────────────────────────────────────────

interface FormState {
  nome: string;
  apelido: string;
  email: string;
  roleId: string;
  timeIds: string[];
  ativo: boolean;
  fotoUrl: string;
  criarNoNutshell: boolean;
}

function defaultForm(): FormState {
  return { nome: "", apelido: "", email: "", roleId: "", timeIds: [], ativo: true, fotoUrl: "", criarNoNutshell: true };
}

function fromColab(c: Colaborador): FormState {
  return {
    nome: c.nome ?? "",
    apelido: c.apelido ?? "",
    email: c.email ?? "",
    roleId: c.roleId ?? "",
    timeIds: c.times.map((t) => t.id),
    ativo: c.ativo,
    fotoUrl: c.fotoUrl ?? "",
    criarNoNutshell: false,
  };
}

// Multi-select compacto estilo dropdown — fecha quando perde foco / clica fora.
// Usado nos filtros pra não ocupar espaço fixo.
function MultiSelectPopover({
  options,
  value,
  onChange,
  placeholder = "Selecionar…",
}: {
  options: Array<{ id: string; label: string }>;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((v) => v !== id));
    else onChange([...value, id]);
  };
  const summary =
    value.length === 0
      ? placeholder
      : value.length === 1
        ? options.find((o) => o.id === value[0])?.label ?? "1 selecionado"
        : `${value.length} selecionados`;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background flex items-center justify-between gap-2 hover:bg-muted/30 transition-colors"
      >
        <span className={value.length === 0 ? "text-muted-foreground" : ""}>{summary}</span>
        <span className="text-muted-foreground text-[10px]">▾</span>
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-1 w-full min-w-[200px] rounded-md border border-border/40 bg-popover shadow-lg max-h-60 overflow-y-auto">
            {options.length === 0 ? (
              <p className="text-xs text-muted-foreground p-2">Nenhum item disponível.</p>
            ) : (
              options.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-muted/40 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={value.includes(opt.id)}
                    onChange={() => toggle(opt.id)}
                    className="h-3.5 w-3.5"
                  />
                  <span>{opt.label}</span>
                </label>
              ))
            )}
            {value.length > 0 ? (
              <div className="border-t border-border/30 px-2 py-1.5 sticky bottom-0 bg-popover">
                <button
                  type="button"
                  className="text-[11px] text-primary hover:underline"
                  onClick={() => onChange([])}
                >
                  Limpar seleção
                </button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

// Multi-select de times (checkboxes inline) — usado nos dialogs (sempre visível).
function TimesMultiSelect({
  options,
  value,
  onChange,
}: {
  options: Array<{ id: string; label: string }>;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((v) => v !== id));
    else onChange([...value, id]);
  };
  return (
    <div className="border border-border/40 rounded-md max-h-40 overflow-y-auto bg-background">
      {options.length === 0 ? (
        <p className="text-xs text-muted-foreground p-2">Nenhum time disponível.</p>
      ) : (
        options.map((opt) => (
          <label
            key={opt.id}
            className="flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted/40 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={value.includes(opt.id)}
              onChange={() => toggle(opt.id)}
              className="h-4 w-4"
            />
            <span>{opt.label}</span>
          </label>
        ))
      )}
    </div>
  );
}

// ── Create / Edit Dialog ──────────────────────────────────────────────────

function ColaboradorDialog({
  open,
  onOpenChange,
  editing,
  onSubmit,
  busy,
  errorMsg,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Colaborador | null;
  onSubmit: (data: FormState) => void;
  busy: boolean;
  errorMsg: string | null;
}) {
  const [form, setForm] = useState<FormState>(defaultForm);
  const { data: rolesData } = useAdminFuncoes();
  const { data: timesData } = useAdminTimes();

  useEffect(() => {
    if (open) setForm(editing ? fromColab(editing) : defaultForm());
  }, [open, editing]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const canSubmit =
    form.nome.trim().length > 0 &&
    form.email.includes("@") &&
    form.roleId !== "" &&
    form.timeIds.length > 0;

  const timeOptions = (timesData?.data ?? []).map((t) => ({ id: t.id, label: t.nome ?? `Time #${t.id}` }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <UserPlus className="h-4 w-4 text-primary" />
            {editing ? "Editar Colaborador" : "Novo Colaborador"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Nome *</label>
              <Input value={form.nome} onChange={(e) => update("nome", e.target.value)} className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Apelido</label>
              <Input
                value={form.apelido}
                onChange={(e) => update("apelido", e.target.value)}
                placeholder="opcional"
                className="h-9 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email *</label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="h-9 text-sm"
              disabled={!!editing}
            />
            {editing ? (
              <p className="text-[10px] text-muted-foreground mt-1">Email não editável após criação.</p>
            ) : null}
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Role *</label>
            <select
              value={form.roleId}
              onChange={(e) => update("roleId", e.target.value)}
              className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
            >
              <option value="">Selecione…</option>
              {(rolesData?.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>{r.nome}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Times/Grupos * <span className="text-muted-foreground/70 font-normal">({form.timeIds.length} selecionado{form.timeIds.length !== 1 ? "s" : ""})</span>
            </label>
            <TimesMultiSelect
              options={timeOptions}
              value={form.timeIds}
              onChange={(ids) => update("timeIds", ids)}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Foto URL (opcional)</label>
            <Input
              value={form.fotoUrl}
              onChange={(e) => update("fotoUrl", e.target.value)}
              placeholder="https://…"
              className="h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="ativo"
              type="checkbox"
              checked={form.ativo}
              onChange={(e) => update("ativo", e.target.checked)}
              className="h-4 w-4"
            />
            <label htmlFor="ativo" className="text-sm">Ativo</label>
          </div>

          {!editing ? (
            <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-md border border-border/30">
              <input
                id="nutshell"
                type="checkbox"
                checked={form.criarNoNutshell}
                onChange={(e) => update("criarNoNutshell", e.target.checked)}
                className="h-4 w-4"
              />
              <label htmlFor="nutshell" className="text-sm">
                Também criar no Nutshell
                <span className="block text-[11px] text-muted-foreground mt-0.5">
                  Se marcado, verifica se já existe; se não existir, cria e envia email de boas-vindas.
                </span>
              </label>
            </div>
          ) : null}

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
            {busy ? "Salvando…" : editing ? "Salvar alterações" : "Criar colaborador"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Import Dialog ─────────────────────────────────────────────────────────

function ImportDialog({
  open,
  onOpenChange,
  onConfirm,
  busy,
  errorMsg,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (data: ImportColaborador) => void;
  busy: boolean;
  errorMsg: string | null;
}) {
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [timeIds, setTimeIds] = useState<string[]>([]);
  const [ativo, setAtivo] = useState(true);
  const [preview, setPreview] = useState<{ found: boolean; nome?: string | null } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const lookupMut = useNutshellLookup();
  const { data: rolesData } = useAdminFuncoes();
  const { data: timesData } = useAdminTimes();

  useEffect(() => {
    if (open) {
      setEmail("");
      setRoleId("");
      setTimeIds([]);
      setAtivo(true);
      setPreview(null);
      setLookupError(null);
    }
  }, [open]);

  const doLookup = async () => {
    if (!email.includes("@")) return;
    setLookupError(null);
    try {
      const r = await lookupMut.mutateAsync(email);
      setPreview(r);
    } catch (err) {
      setLookupError(getApiErrorMessage(err));
      setPreview(null);
    }
  };

  const canConfirm = preview?.found && roleId && timeIds.length > 0;
  const timeOptions = (timesData?.data ?? []).map((t) => ({ id: t.id, label: t.nome ?? `Time #${t.id}` }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Download className="h-4 w-4 text-primary" />
            Importar do Nutshell
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email do usuário</label>
            <div className="flex gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@empresa.com"
                className="h-9 text-sm flex-1"
              />
              <Button size="sm" variant="outline" onClick={doLookup} disabled={lookupMut.isPending || !email.includes("@")}>
                {lookupMut.isPending ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                Buscar
              </Button>
            </div>
          </div>

          {lookupError ? (
            <div className="text-xs text-destructive p-2 bg-destructive/10 rounded-md border border-destructive/30">
              {lookupError}
            </div>
          ) : null}

          {preview ? (
            preview.found ? (
              <div className="p-3 bg-emerald-500/10 rounded-md border border-emerald-500/30 text-xs">
                <p className="font-semibold text-emerald-700 mb-1">Encontrado no Nutshell:</p>
                <p>{preview.nome ?? "—"}</p>
              </div>
            ) : (
              <div className="p-3 bg-amber-500/10 rounded-md border border-amber-500/30 text-xs text-amber-700">
                Nenhum usuário encontrado no Nutshell com esse email.
              </div>
            )
          ) : null}

          {preview?.found ? (
            <>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Role *</label>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
                >
                  <option value="">Selecione…</option>
                  {(rolesData?.data ?? []).map((r) => (
                    <option key={r.id} value={r.id}>{r.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                  Times/Grupos * <span className="text-muted-foreground/70 font-normal">({timeIds.length} selecionado{timeIds.length !== 1 ? "s" : ""})</span>
                </label>
                <TimesMultiSelect options={timeOptions} value={timeIds} onChange={setTimeIds} />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="import-ativo"
                  type="checkbox"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="import-ativo" className="text-sm">Ativo</label>
              </div>
            </>
          ) : null}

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
          <Button
            size="sm"
            disabled={!canConfirm || busy}
            onClick={() => onConfirm({ email, roleId, timeIds, ativo })}
          >
            {busy ? "Importando…" : "Importar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default function AdminColaboradoresPage() {
  const { data, isLoading, isError, error } = useColaboradores();
  const createMut = useCreateColaborador();
  const updateMut = useUpdateColaborador();
  const importMut = useImportColaborador();
  const exportMut = useExportColaborador();
  const deleteMut = useDeleteColaborador();

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Colaborador | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [criticalError, setCriticalError] = useState<{ title: string; message: string } | null>(null);
  // Filtros
  const [filterAtivo, setFilterAtivo] = useState<"" | "true" | "false">("");
  const [filterId, setFilterId] = useState("");
  const [filterNutshellId, setFilterNutshellId] = useState("");
  const [filterNome, setFilterNome] = useState("");
  const [filterEmail, setFilterEmail] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");
  const [filterTimeIds, setFilterTimeIds] = useState<string[]>([]);
  const { data: rolesData } = useAdminFuncoes();
  const { data: timesData } = useAdminTimes();

  const filtered = useMemo(() => {
    const list = data ?? [];
    return list.filter((c) => {
      if (filterAtivo === "true" && !c.ativo) return false;
      if (filterAtivo === "false" && c.ativo) return false;
      if (filterId && !c.id.includes(filterId.trim())) return false;
      if (filterNutshellId && !(c.nutshellId ?? "").includes(filterNutshellId.trim())) return false;
      if (filterNome && !(c.nome ?? "").toLowerCase().includes(filterNome.toLowerCase().trim())) return false;
      if (filterEmail && !(c.email ?? "").toLowerCase().includes(filterEmail.toLowerCase().trim())) return false;
      if (filterRoleId && c.roleId !== filterRoleId) return false;
      if (filterTimeIds.length > 0) {
        const colabTimeIds = c.times.map((t) => t.id);
        if (!filterTimeIds.some((id) => colabTimeIds.includes(id))) return false;
      }
      return true;
    });
  }, [data, filterAtivo, filterId, filterNutshellId, filterNome, filterEmail, filterRoleId, filterTimeIds]);

  const filterTimeOptions = (timesData?.data ?? []).map((t) => ({ id: t.id, label: t.nome ?? `Time #${t.id}` }));

  const clearFilters = () => {
    setFilterAtivo("");
    setFilterId("");
    setFilterNutshellId("");
    setFilterNome("");
    setFilterEmail("");
    setFilterRoleId("");
    setFilterTimeIds([]);
  };

  const hasActiveFilter =
    filterAtivo !== "" || filterId !== "" || filterNutshellId !== "" ||
    filterNome !== "" || filterEmail !== "" || filterRoleId !== "" ||
    filterTimeIds.length > 0;

  const openNew = () => {
    setEditing(null);
    setFormError(null);
    setCreateOpen(true);
  };
  const openEdit = (c: Colaborador) => {
    setEditing(c);
    setFormError(null);
    setCreateOpen(true);
  };
  const openImport = () => {
    setImportError(null);
    setImportOpen(true);
  };

  const handleSubmit = async (form: FormState) => {
    setFormError(null);
    try {
      if (editing) {
        const payload: UpdateColaborador = {
          nome: form.nome,
          apelido: form.apelido.trim() === "" ? null : form.apelido.trim(),
          email: form.email,
          roleId: form.roleId,
          timeIds: form.timeIds,
          ativo: form.ativo,
          fotoUrl: form.fotoUrl || null,
        };
        await updateMut.mutateAsync({ id: editing.id, data: payload });
      } else {
        const payload: CreateColaborador = {
          nome: form.nome,
          ...(form.apelido.trim() ? { apelido: form.apelido.trim() } : {}),
          email: form.email,
          roleId: form.roleId,
          timeIds: form.timeIds,
          ativo: form.ativo,
          ...(form.fotoUrl ? { fotoUrl: form.fotoUrl } : {}),
          criarNoNutshell: form.criarNoNutshell,
        };
        await createMut.mutateAsync(payload);
      }
      setCreateOpen(false);
    } catch (err) {
      const code = getApiErrorCode(err);
      const msg = getApiErrorMessage(err);
      if (code === "DB_FAILED_AFTER_NUTSHELL_CREATE") {
        setCreateOpen(false);
        setCriticalError({
          title: "Inconsistência detectada",
          message: msg,
        });
      } else {
        setFormError(msg);
      }
    }
  };

  const handleImport = async (data: ImportColaborador) => {
    setImportError(null);
    try {
      await importMut.mutateAsync(data);
      setImportOpen(false);
    } catch (err) {
      setImportError(getApiErrorMessage(err));
    }
  };

  const handleExport = async (c: Colaborador) => {
    try {
      await exportMut.mutateAsync(c.id);
    } catch (err) {
      window.alert(`Erro ao exportar: ${getApiErrorMessage(err)}`);
    }
  };

  const handleDelete = async (c: Colaborador) => {
    const confirmed = window.confirm(
      `Excluir colaborador "${c.nome ?? c.email}"?\n${
        c.temNutshell ? "Será removido (ou desabilitado) também no Nutshell." : "Não tem cadastro no Nutshell."
      }`,
    );
    if (!confirmed) return;
    try {
      await deleteMut.mutateAsync(c.id);
    } catch (err) {
      window.alert(`Erro ao excluir: ${getApiErrorMessage(err)}`);
    }
  };

  const submitBusy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Colaboradores</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie usuários internos. Sincronize com Nutshell quando necessário.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-2" onClick={openImport}>
            <Download className="h-3.5 w-3.5" />
            Importar do Nutshell
          </Button>
          <Button size="sm" className="gap-2" onClick={openNew}>
            <Plus className="h-3.5 w-3.5" />
            Novo Colaborador
          </Button>
        </div>
      </div>

      <Card className="border-border/30">
        <CardContent className="p-3 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">ID</label>
              <Input value={filterId} onChange={(e) => setFilterId(e.target.value)} placeholder="ID interno" className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">ID Nutshell</label>
              <Input value={filterNutshellId} onChange={(e) => setFilterNutshellId(e.target.value)} placeholder="Nutshell ID" className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Role</label>
              <select
                value={filterRoleId}
                onChange={(e) => setFilterRoleId(e.target.value)}
                className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
              >
                <option value="">Todas</option>
                {(rolesData?.data ?? []).map((r) => (
                  <option key={r.id} value={r.id}>{r.nome}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Nome</label>
              <Input value={filterNome} onChange={(e) => setFilterNome(e.target.value)} placeholder="Buscar nome…" className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Email</label>
              <Input value={filterEmail} onChange={(e) => setFilterEmail(e.target.value)} placeholder="Buscar email…" className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Times</label>
              <MultiSelectPopover
                options={filterTimeOptions}
                value={filterTimeIds}
                onChange={setFilterTimeIds}
                placeholder="Todos"
              />
            </div>
          </div>
          {hasActiveFilter ? (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{filtered.length} de {(data ?? []).length} colaboradores</span>
              <button onClick={clearFilters} className="text-primary hover:underline font-medium">
                Limpar filtros
              </button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border/30">
        <CardContent className="p-0">
          {isError ? (
            <p className="text-sm text-destructive p-4">
              Erro ao carregar: {error instanceof Error ? error.message : "desconhecido"}
            </p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Nome</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Email</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Role</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Time</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Nutshell</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Status</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3 w-32"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7} className="px-3 py-2">
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-8">
                    Nenhum colaborador encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((c) => (
                  <TableRow key={c.id} className="border-border/20 hover:bg-muted/10">
                    <TableCell className="text-xs px-3 py-2 font-medium">
                      <div className="flex items-center gap-2">
                        {c.iconUrl || c.fotoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={c.iconUrl ?? c.fotoUrl ?? ""}
                            alt={c.nome ?? ""}
                            className="h-6 w-6 rounded-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-[9px] font-bold">
                            {(c.nome ?? "?").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="flex flex-col">
                          <span>{c.nome ?? "—"}</span>
                          {c.apelido ? (
                            <span className="text-[10px] text-muted-foreground">{c.apelido}</span>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs px-3 py-2 text-muted-foreground">{c.email ?? "—"}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{c.roleNome ?? "—"}</TableCell>
                    <TableCell className="text-xs px-3 py-2">
                      {c.times.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {c.times.map((t) => (
                            <Badge key={t.id} variant="outline" className="text-[10px]">
                              {t.nome ?? `#${t.id}`}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-2">
                      {c.temNutshell ? (
                        <Badge variant="default" className="text-[10px]">#{c.nutshellId}</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">—</Badge>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-2">
                      {c.ativo ? (
                        <Badge variant="default" className="text-[10px]">Ativo</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">Inativo</Badge>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        {!c.temNutshell ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Exportar para Nutshell"
                            onClick={() => handleExport(c)}
                            disabled={exportMut.isPending}
                          >
                            <Upload className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Editar" onClick={() => openEdit(c)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          title="Excluir"
                          onClick={() => handleDelete(c)}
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

      <ColaboradorDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        editing={editing}
        onSubmit={handleSubmit}
        busy={submitBusy}
        errorMsg={formError}
      />

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onConfirm={handleImport}
        busy={importMut.isPending}
        errorMsg={importError}
      />

      {criticalError ? (
        <CriticalErrorDialog
          open
          onClose={() => setCriticalError(null)}
          title={criticalError.title}
          message={criticalError.message}
        />
      ) : null}
    </div>
  );
}
