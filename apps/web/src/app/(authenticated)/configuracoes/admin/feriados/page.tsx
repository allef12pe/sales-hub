"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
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
  useCreateFeriado,
  useDeleteFeriado,
  useFeriados,
  useUpdateFeriado,
} from "@/features/configuracoes";
import type { CreateFeriado, Feriado, TipoFeriado, UpdateFeriado } from "@sales-hub/contracts";

const TIPOS: ReadonlyArray<{ value: TipoFeriado; label: string }> = [
  { value: "nacional", label: "Nacional" },
  { value: "estadual", label: "Estadual" },
  { value: "municipal", label: "Municipal" },
  { value: "empresa", label: "Empresa" },
];

const TIPO_BADGE: Record<TipoFeriado, "default" | "secondary" | "outline" | "destructive"> = {
  nacional: "default",
  estadual: "secondary",
  municipal: "outline",
  empresa: "outline",
};

function tipoLabel(v: string) {
  return TIPOS.find((t) => t.value === v)?.label ?? v;
}

function fmtDate(s: string) {
  try {
    return format(parseISO(s), "dd/MM/yyyy", { locale: ptBR });
  } catch {
    return s;
  }
}

function diaSemana(s: string) {
  try {
    return format(parseISO(s), "EEEE", { locale: ptBR });
  } catch {
    return "";
  }
}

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
  data: string;
  descricao: string;
  tipo: TipoFeriado;
}

function defaultForm(): FormState {
  return { data: "", descricao: "", tipo: "nacional" };
}

function fromFeriado(f: Feriado): FormState {
  return { data: f.data, descricao: f.descricao, tipo: f.tipo };
}

// ── Dialog ────────────────────────────────────────────────────────────────

function FeriadoDialog({
  open,
  onOpenChange,
  editing,
  onSubmit,
  busy,
  errorMsg,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Feriado | null;
  onSubmit: (data: FormState, originalData?: string) => void;
  busy: boolean;
  errorMsg: string | null;
}) {
  const [form, setForm] = useState<FormState>(defaultForm);

  useEffect(() => {
    if (open) setForm(editing ? fromFeriado(editing) : defaultForm());
  }, [open, editing]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const canSubmit = form.data !== "" && form.descricao.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4 text-primary" />
            {editing ? "Editar Feriado" : "Novo Feriado"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Data *</label>
            <Input
              type="date"
              value={form.data}
              onChange={(e) => update("data", e.target.value)}
              className="h-9 text-sm"
            />
            {form.data ? (
              <p className="text-[11px] text-muted-foreground mt-1">
                {fmtDate(form.data)} · {diaSemana(form.data)}
              </p>
            ) : null}
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Descrição *</label>
            <Input
              value={form.descricao}
              onChange={(e) => update("descricao", e.target.value)}
              placeholder="Ex: Natal, Independência"
              className="h-9 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Tipo</label>
            <select
              value={form.tipo}
              onChange={(e) => update("tipo", e.target.value as TipoFeriado)}
              className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
            >
              {TIPOS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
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
          <Button
            size="sm"
            disabled={!canSubmit || busy}
            onClick={() => onSubmit(form, editing?.data)}
          >
            {busy ? "Salvando…" : editing ? "Salvar alterações" : "Criar feriado"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

const MESES = [
  { v: "1", l: "Janeiro" }, { v: "2", l: "Fevereiro" }, { v: "3", l: "Março" },
  { v: "4", l: "Abril" }, { v: "5", l: "Maio" }, { v: "6", l: "Junho" },
  { v: "7", l: "Julho" }, { v: "8", l: "Agosto" }, { v: "9", l: "Setembro" },
  { v: "10", l: "Outubro" }, { v: "11", l: "Novembro" }, { v: "12", l: "Dezembro" },
];

export default function AdminFeriadosPage() {
  const currentYear = new Date().getFullYear();
  const [filterAno, setFilterAno] = useState<string>(String(currentYear));
  const [filterMes, setFilterMes] = useState<string>("");
  const [filterTipo, setFilterTipo] = useState<string>("");
  const [filterBusca, setFilterBusca] = useState<string>("");

  const filters = useMemo(
    () => ({
      ...(filterAno ? { ano: filterAno } : {}),
      ...(filterMes ? { mes: filterMes } : {}),
      ...(filterTipo ? { tipo: filterTipo as TipoFeriado } : {}),
      ...(filterBusca ? { busca: filterBusca } : {}),
    }),
    [filterAno, filterMes, filterTipo, filterBusca],
  );

  const { data, isLoading, isError, error } = useFeriados(filters);
  const createMut = useCreateFeriado();
  const updateMut = useUpdateFeriado();
  const deleteMut = useDeleteFeriado();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Feriado | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  };
  const openEdit = (f: Feriado) => {
    setEditing(f);
    setFormError(null);
    setDialogOpen(true);
  };

  const clearFilters = () => {
    setFilterAno("");
    setFilterMes("");
    setFilterTipo("");
    setFilterBusca("");
  };
  const hasActiveFilter =
    filterAno !== String(currentYear) || filterMes !== "" || filterTipo !== "" || filterBusca !== "";

  const handleSubmit = async (form: FormState, originalData?: string) => {
    setFormError(null);
    try {
      if (editing && originalData) {
        const payload: UpdateFeriado = {
          descricao: form.descricao,
          tipo: form.tipo,
          ...(form.data !== originalData ? { novaData: form.data } : {}),
        };
        await updateMut.mutateAsync({ data: originalData, payload });
      } else {
        const payload: CreateFeriado = {
          data: form.data,
          descricao: form.descricao.trim(),
          tipo: form.tipo,
        };
        await createMut.mutateAsync(payload);
      }
      setDialogOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (f: Feriado) => {
    const confirmed = window.confirm(
      `Excluir feriado "${f.descricao}" em ${fmtDate(f.data)}?`,
    );
    if (!confirmed) return;
    try {
      await deleteMut.mutateAsync(f.data);
    } catch (err) {
      window.alert(`Erro ao excluir: ${getApiErrorMessage(err)}`);
    }
  };

  const submitBusy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Feriados</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie feriados, pontos facultativos e datas com expediente reduzido.
          </p>
        </div>
        <Button size="sm" className="gap-2" onClick={openNew}>
          <Plus className="h-3.5 w-3.5" />
          Novo Feriado
        </Button>
      </div>

      {/* Filtros */}
      <Card className="border-border/30">
        <CardContent className="p-3 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Ano</label>
              <Input
                type="number"
                value={filterAno}
                onChange={(e) => setFilterAno(e.target.value)}
                placeholder="todos"
                min={2000}
                max={2200}
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Mês</label>
              <select
                value={filterMes}
                onChange={(e) => setFilterMes(e.target.value)}
                className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
              >
                <option value="">Todos</option>
                {MESES.map((m) => (
                  <option key={m.v} value={m.v}>{m.l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Tipo</label>
              <select
                value={filterTipo}
                onChange={(e) => setFilterTipo(e.target.value)}
                className="w-full h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
              >
                <option value="">Todos</option>
                {TIPOS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">Buscar</label>
              <Input
                value={filterBusca}
                onChange={(e) => setFilterBusca(e.target.value)}
                placeholder="Descrição…"
                className="h-8 text-xs"
              />
            </div>
          </div>
          {hasActiveFilter ? (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{(data ?? []).length} feriado(s) com filtros aplicados</span>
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
              Erro ao carregar: {error instanceof Error ? error.message : "desconhecido"}
            </p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Data</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Dia da semana</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Descrição</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Tipo</TableHead>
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
              ) : !data || data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">
                    Nenhum feriado encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((f) => (
                  <TableRow key={f.data} className="border-border/20 hover:bg-muted/10">
                    <TableCell className="text-xs px-3 py-2 font-medium">{fmtDate(f.data)}</TableCell>
                    <TableCell className="text-xs px-3 py-2 text-muted-foreground capitalize">{diaSemana(f.data)}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{f.descricao}</TableCell>
                    <TableCell className="px-3 py-2">
                      <Badge variant={TIPO_BADGE[f.tipo]} className="text-[10px]">
                        {tipoLabel(f.tipo)}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Editar" onClick={() => openEdit(f)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          title="Excluir"
                          onClick={() => handleDelete(f)}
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

      <FeriadoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSubmit={handleSubmit}
        busy={submitBusy}
        errorMsg={formError}
      />
    </div>
  );
}
