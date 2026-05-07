"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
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
  useAdminFuncoes,
  useAdminMetas,
  useAdminTimes,
  useAdminUsuarios,
  useCreateMeta,
  useDeleteMeta,
  useUpdateMeta,
} from "@/features/configuracoes";
import {
  METRICAS_CONHECIDAS,
  type CreateMeta,
  type EscopoMeta,
  type Granularidade,
  type Meta,
} from "@sales-hub/contracts";

// ── Helpers ───────────────────────────────────────────────────────────────

const GRANULARIDADE_LABELS: Record<Granularidade, string> = {
  diaria: "Diária",
  semanal: "Semanal",
  mensal: "Mensal",
  trimestral: "Trimestral",
  anual: "Anual",
};

const ESCOPO_LABELS: Record<EscopoMeta, string> = {
  individual: "Individual",
  time: "Time",
  role: "Função (SDR/Closer)",
  global: "Global",
};

const ESCOPO_VARIANTS: Record<EscopoMeta, "default" | "secondary" | "outline" | "destructive"> = {
  individual: "default",
  time: "secondary",
  role: "outline",
  global: "outline",
};

/**
 * Snap de período baseado em granularidade.
 * Recebe uma data de referência (qualquer dia dentro do período desejado) e
 * retorna { inicio, fim } no formato YYYY-MM-DD alinhados aos limites.
 *
 * - diaria:     mesmo dia
 * - semanal:    segunda-feira (start) → domingo (end) que contém a referência
 * - mensal:     dia 1 → último dia do mês
 * - trimestral: dia 1 do mês selecionado → último dia do mês + 2
 * - anual:      01/jan → 31/dez do ano
 */
function snapPeriod(reference: string, gran: Granularidade): { inicio: string; fim: string } {
  if (!reference) return { inicio: "", fim: "" };
  const d = parseISO(reference);
  if (gran === "diaria") return { inicio: reference, fim: reference };
  if (gran === "semanal") {
    const day = d.getDay(); // 0=Dom, 1=Seg, ..., 6=Sab
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(d);
    monday.setDate(monday.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    return { inicio: monday.toISOString().slice(0, 10), fim: sunday.toISOString().slice(0, 10) };
  }
  if (gran === "mensal") {
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return { inicio: start.toISOString().slice(0, 10), fim: end.toISOString().slice(0, 10) };
  }
  if (gran === "trimestral") {
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 3, 0);
    return { inicio: start.toISOString().slice(0, 10), fim: end.toISOString().slice(0, 10) };
  }
  // anual
  return { inicio: `${d.getFullYear()}-01-01`, fim: `${d.getFullYear()}-12-31` };
}

function fmtDateRange(start: string, end: string) {
  try {
    return `${format(parseISO(start), "dd/MM/yy", { locale: ptBR })} – ${format(parseISO(end), "dd/MM/yy", { locale: ptBR })}`;
  } catch {
    return `${start} – ${end}`;
  }
}

function metricaLabel(value: string) {
  return METRICAS_CONHECIDAS.find((m) => m.value === value)?.label ?? value;
}

function escopoTarget(meta: Meta): string {
  if (meta.escopo === "individual") return meta.usuarioNome ?? `Usuário #${meta.usuarioId}`;
  if (meta.escopo === "time") return meta.timeNome ?? `Time #${meta.timeId}`;
  if (meta.escopo === "role") return meta.roleNome ?? `Role #${meta.roleId}`;
  return "Toda empresa";
}

// ── Dialog: criar/editar meta ─────────────────────────────────────────────

interface MetaFormState {
  escopo: EscopoMeta;
  usuarioId: string;
  timeId: string;
  roleId: string;
  metrica: string;
  granularidade: Granularidade;
  periodoInicio: string;
  periodoFim: string;
  valor: string;
  ativo: boolean;
  nivel: 1 | 2 | 3;
}

function defaultForm(): MetaFormState {
  const today = new Date().toISOString().slice(0, 10);
  const { inicio, fim } = snapPeriod(today, "semanal");
  return {
    escopo: "individual",
    usuarioId: "",
    timeId: "",
    roleId: "",
    metrica: "ra",
    granularidade: "semanal",
    periodoInicio: inicio,
    periodoFim: fim,
    valor: "",
    ativo: true,
    nivel: 1,
  };
}

function MetaDialog({
  open,
  onOpenChange,
  editing,
  onSubmit,
  busy,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Meta | null;
  onSubmit: (data: CreateMeta) => void;
  busy: boolean;
}) {
  const [form, setForm] = useState<MetaFormState>(defaultForm);
  const { data: usuariosData } = useAdminUsuarios();
  const { data: timesData } = useAdminTimes();
  const { data: funcoesData } = useAdminFuncoes();

  // Reset form when opening (or load editing)
  useMemo(() => {
    if (open) {
      if (editing) {
        setForm({
          escopo: editing.escopo,
          usuarioId: editing.usuarioId ?? "",
          timeId: editing.timeId ?? "",
          roleId: editing.roleId ?? "",
          metrica: editing.metrica,
          granularidade: editing.granularidade,
          periodoInicio: editing.periodoInicio,
          periodoFim: editing.periodoFim,
          valor: String(editing.valor),
          ativo: editing.ativo,
          nivel: (editing.nivel as 1 | 2 | 3) ?? 1,
        });
      } else {
        setForm(defaultForm());
      }
    }
  }, [open, editing]);

  const update = <K extends keyof MetaFormState>(key: K, value: MetaFormState[K]) => {
    setForm((p) => ({ ...p, [key]: value }));
  };

  // Ao trocar granularidade, re-snap o período usando inicio atual como referência
  const onChangeGranularidade = (g: Granularidade) => {
    setForm((p) => {
      const ref = p.periodoInicio || new Date().toISOString().slice(0, 10);
      const { inicio, fim } = snapPeriod(ref, g);
      return { ...p, granularidade: g, periodoInicio: inicio, periodoFim: fim };
    });
  };

  // Aplica snap a partir da referência escolhida pelo usuário
  const onChangeReference = (v: string) => {
    setForm((p) => {
      const { inicio, fim } = snapPeriod(v, p.granularidade);
      return { ...p, periodoInicio: inicio, periodoFim: fim };
    });
  };

  // Anual: input numérico (ano) → converte pra YYYY-01-01 antes do snap
  const onChangeAno = (yearStr: string) => {
    const yearNum = parseInt(yearStr, 10);
    if (!Number.isFinite(yearNum) || yearNum < 1900 || yearNum > 2200) {
      setForm((p) => ({ ...p, periodoInicio: "", periodoFim: "" }));
      return;
    }
    onChangeReference(`${yearNum}-01-01`);
  };

  // Mensal/Trimestral: input <month> retorna "YYYY-MM" → vira "YYYY-MM-01"
  const onChangeMes = (yyyymm: string) => {
    if (!yyyymm) {
      setForm((p) => ({ ...p, periodoInicio: "", periodoFim: "" }));
      return;
    }
    onChangeReference(`${yyyymm}-01`);
  };

  const handleSubmit = () => {
    const valorNum = Number(form.valor);
    if (!Number.isFinite(valorNum)) return;
    const payload: CreateMeta = {
      granularidade: form.granularidade,
      metrica: form.metrica.trim(),
      periodoInicio: form.periodoInicio,
      periodoFim: form.periodoFim,
      valor: valorNum,
      ativo: form.ativo,
      nivel: form.nivel,
      usuarioId: form.escopo === "individual" ? form.usuarioId || null : null,
      timeId: form.escopo === "time" ? form.timeId || null : null,
      roleId: form.escopo === "role" ? form.roleId || null : null,
    };
    onSubmit(payload);
  };

  const canSubmit =
    form.metrica.trim().length > 0 &&
    form.periodoInicio !== "" &&
    form.periodoFim !== "" &&
    form.valor !== "" &&
    Number.isFinite(Number(form.valor)) &&
    (form.escopo === "global" ||
      (form.escopo === "individual" && form.usuarioId !== "") ||
      (form.escopo === "time" && form.timeId !== "") ||
      (form.escopo === "role" && form.roleId !== ""));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4 text-primary" />
            {editing ? "Editar Meta" : "Nova Meta"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Escopo */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Escopo</label>
            <div className="grid grid-cols-4 gap-2">
              {(["individual", "time", "role", "global"] as EscopoMeta[]).map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => update("escopo", e)}
                  className={`px-2 py-2 rounded-md text-xs font-medium border transition-colors ${
                    form.escopo === e
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/40 text-muted-foreground hover:bg-muted/30"
                  }`}
                >
                  {ESCOPO_LABELS[e]}
                </button>
              ))}
            </div>
          </div>

          {/* Target conditional */}
          {form.escopo === "individual" ? (
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Usuário</label>
              <select
                value={form.usuarioId}
                onChange={(e) => update("usuarioId", e.target.value)}
                className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
              >
                <option value="">Selecione…</option>
                {(usuariosData?.data ?? []).map((u) => (
                  <option key={u.id} value={u.id}>{u.nome ?? u.id}</option>
                ))}
              </select>
            </div>
          ) : null}
          {form.escopo === "time" ? (
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Time</label>
              <select
                value={form.timeId}
                onChange={(e) => update("timeId", e.target.value)}
                className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
              >
                <option value="">Selecione…</option>
                {(timesData?.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>{t.nome ?? `Time #${t.id}`}</option>
                ))}
              </select>
            </div>
          ) : null}
          {form.escopo === "role" ? (
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Função</label>
              <select
                value={form.roleId}
                onChange={(e) => update("roleId", e.target.value)}
                className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
              >
                <option value="">Selecione…</option>
                {(funcoesData?.data ?? []).map((f) => (
                  <option key={f.id} value={f.id}>{f.nome}</option>
                ))}
              </select>
            </div>
          ) : null}

          {/* Métrica */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Métrica</label>
            <div className="flex gap-2">
              <select
                value={METRICAS_CONHECIDAS.some((m) => m.value === form.metrica) ? form.metrica : ""}
                onChange={(e) => e.target.value && update("metrica", e.target.value)}
                className="h-9 px-2 text-sm rounded-md border border-border/40 bg-background flex-1"
              >
                <option value="">Customizada…</option>
                {METRICAS_CONHECIDAS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
              <Input
                value={form.metrica}
                onChange={(e) => update("metrica", e.target.value)}
                placeholder="ex: ra, won, no_show"
                className="h-9 text-sm flex-1"
              />
            </div>
          </div>

          {/* Granularidade + Nível + Valor */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Granularidade</label>
              <select
                value={form.granularidade}
                onChange={(e) => onChangeGranularidade(e.target.value as Granularidade)}
                className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
              >
                {(Object.keys(GRANULARIDADE_LABELS) as Granularidade[]).map((g) => (
                  <option key={g} value={g}>{GRANULARIDADE_LABELS[g]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Nível</label>
              <select
                value={form.nivel}
                onChange={(e) => update("nivel", Number(e.target.value) as 1 | 2 | 3)}
                className="w-full h-9 px-2 text-sm rounded-md border border-border/40 bg-background"
              >
                <option value={1}>1 (obrigatório)</option>
                <option value={2}>2 (bônus)</option>
                <option value={3}>3 (bônus)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Valor da Meta</label>
              <Input
                type="number"
                step="0.01"
                value={form.valor}
                onChange={(e) => update("valor", e.target.value)}
                placeholder="0"
                className="h-9 text-sm"
              />
            </div>
          </div>

          {/* Período — input condicional pela granularidade */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              {form.granularidade === "diaria" && "Dia"}
              {form.granularidade === "semanal" && "Semana (selecione qualquer dia da semana)"}
              {form.granularidade === "mensal" && "Mês"}
              {form.granularidade === "trimestral" && "Mês inicial do trimestre"}
              {form.granularidade === "anual" && "Ano"}
            </label>

            {form.granularidade === "diaria" || form.granularidade === "semanal" ? (
              <Input
                type="date"
                value={form.periodoInicio}
                onChange={(e) => onChangeReference(e.target.value)}
                className="h-9 text-sm"
              />
            ) : null}

            {form.granularidade === "mensal" || form.granularidade === "trimestral" ? (
              <Input
                type="month"
                value={form.periodoInicio ? form.periodoInicio.slice(0, 7) : ""}
                onChange={(e) => onChangeMes(e.target.value)}
                className="h-9 text-sm"
              />
            ) : null}

            {form.granularidade === "anual" ? (
              <Input
                type="number"
                min={2000}
                max={2200}
                step={1}
                value={form.periodoInicio ? form.periodoInicio.slice(0, 4) : ""}
                onChange={(e) => onChangeAno(e.target.value)}
                placeholder={String(new Date().getFullYear())}
                className="h-9 text-sm"
              />
            ) : null}

            {form.periodoInicio && form.periodoFim ? (
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Período aplicado: <strong>{form.periodoInicio}</strong> até <strong>{form.periodoFim}</strong>
              </p>
            ) : null}
          </div>

          {/* Ativo */}
          <div className="flex items-center gap-2">
            <input
              id="meta-ativo"
              type="checkbox"
              checked={form.ativo}
              onChange={(e) => update("ativo", e.target.checked)}
              className="h-4 w-4"
            />
            <label htmlFor="meta-ativo" className="text-sm">Meta ativa</label>
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" size="sm">Cancelar</Button>
          </DialogClose>
          <Button size="sm" disabled={!canSubmit || busy} onClick={handleSubmit}>
            {busy ? "Salvando…" : editing ? "Salvar alterações" : "Criar meta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default function AdminMetasPage() {
  const [filterEscopo, setFilterEscopo] = useState<EscopoMeta | "">("");
  const [filterGran, setFilterGran] = useState<Granularidade | "">("");
  const [filterMetrica, setFilterMetrica] = useState("");
  const [filterAtivo, setFilterAtivo] = useState<"" | "true" | "false">("true");
  const [filterTimeId, setFilterTimeId] = useState("");
  const [filterNivel, setFilterNivel] = useState<"" | "1" | "2" | "3">("");

  const { data: timesForFilter } = useAdminTimes();

  const filters = useMemo(
    () => ({
      ...(filterEscopo ? { escopo: filterEscopo } : {}),
      ...(filterGran ? { granularidade: filterGran } : {}),
      ...(filterMetrica ? { metrica: filterMetrica } : {}),
      ...(filterAtivo ? { ativo: filterAtivo } : {}),
      ...(filterTimeId ? { timeId: filterTimeId } : {}),
      ...(filterNivel ? { nivel: filterNivel } : {}),
    }),
    [filterEscopo, filterGran, filterMetrica, filterAtivo, filterTimeId, filterNivel],
  );

  const { data, isLoading, isError, error } = useAdminMetas(filters);
  const createMut = useCreateMeta();
  const updateMut = useUpdateMeta();
  const deleteMut = useDeleteMeta();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Meta | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setSubmitError(null);
    setDialogOpen(true);
  };

  const openEdit = (m: Meta) => {
    setEditing(m);
    setSubmitError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (payload: CreateMeta) => {
    setSubmitError(null);
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, data: payload });
      } else {
        await createMut.mutateAsync(payload);
      }
      setDialogOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar";
      setSubmitError(msg);
    }
  };

  const handleDelete = async (m: Meta) => {
    const confirmDelete = window.confirm(
      `Excluir meta "${metricaLabel(m.metrica)}" para ${escopoTarget(m)} (${fmtDateRange(m.periodoInicio, m.periodoFim)})?`,
    );
    if (!confirmDelete) return;
    await deleteMut.mutateAsync(m.id);
  };

  const busy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Metas</h2>
          <p className="text-sm text-muted-foreground">
            Configure metas por escopo (individual / time / função / global) e granularidade.
          </p>
        </div>
        <Button size="sm" onClick={openNew} className="gap-2">
          <Plus className="h-3.5 w-3.5" />
          Nova Meta
        </Button>
      </div>

      {/* Filtros — padrão: label em cima, controle em baixo */}
      <Card className="border-border/30">
        <CardContent className="p-3 flex flex-wrap items-start gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Escopo</label>
            <select
              value={filterEscopo}
              onChange={(e) => setFilterEscopo(e.target.value as EscopoMeta | "")}
              className="h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
            >
              <option value="">Todos</option>
              {(Object.keys(ESCOPO_LABELS) as EscopoMeta[]).map((e) => (
                <option key={e} value={e}>{ESCOPO_LABELS[e]}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Time (alvo)</label>
            <select
              value={filterTimeId}
              onChange={(e) => setFilterTimeId(e.target.value)}
              className="h-8 px-2 text-xs rounded-md border border-border/40 bg-background min-w-[140px]"
            >
              <option value="">Todos</option>
              {(timesForFilter?.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>{t.nome ?? `Time #${t.id}`}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Granularidade</label>
            <select
              value={filterGran}
              onChange={(e) => setFilterGran(e.target.value as Granularidade | "")}
              className="h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
            >
              <option value="">Todas</option>
              {(Object.keys(GRANULARIDADE_LABELS) as Granularidade[]).map((g) => (
                <option key={g} value={g}>{GRANULARIDADE_LABELS[g]}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Métrica</label>
            <Input
              value={filterMetrica}
              onChange={(e) => setFilterMetrica(e.target.value)}
              placeholder="todas"
              className="h-8 text-xs w-32"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Nível</label>
            <select
              value={filterNivel}
              onChange={(e) => setFilterNivel(e.target.value as "" | "1" | "2" | "3")}
              className="h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
            >
              <option value="">Todos</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Status</label>
            <select
              value={filterAtivo}
              onChange={(e) => setFilterAtivo(e.target.value as "" | "true" | "false")}
              className="h-8 px-2 text-xs rounded-md border border-border/40 bg-background"
            >
              <option value="">Todos</option>
              <option value="true">Ativas</option>
              <option value="false">Inativas</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Lista */}
      <Card className="border-border/30">
        <CardContent className="p-0">
          {isError ? (
            <p className="text-sm text-destructive p-4">
              Erro ao carregar metas: {error instanceof Error ? error.message : "desconhecido"}
            </p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Escopo</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Alvo</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Métrica</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Granularidade</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Nível</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Período</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3 text-right">Valor</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">Status</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3 w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={9} className="px-3 py-2">
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : !data || data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-xs text-muted-foreground py-8">
                    Nenhuma meta cadastrada com esses filtros.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((m) => (
                  <TableRow key={m.id} className="border-border/20 hover:bg-muted/10">
                    <TableCell className="px-3 py-2">
                      <Badge variant={ESCOPO_VARIANTS[m.escopo]} className="text-[10px]">
                        {ESCOPO_LABELS[m.escopo]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs px-3 py-2 font-medium">{escopoTarget(m)}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{metricaLabel(m.metrica)}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{GRANULARIDADE_LABELS[m.granularidade]}</TableCell>
                    <TableCell className="text-xs px-3 py-2">
                      <Badge variant={m.nivel === 1 ? "default" : "outline"} className="text-[10px]">
                        N{m.nivel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs px-3 py-2">{fmtDateRange(m.periodoInicio, m.periodoFim)}</TableCell>
                    <TableCell className="text-xs px-3 py-2 text-right font-bold text-primary">{m.valor}</TableCell>
                    <TableCell className="px-3 py-2">
                      {m.ativo ? (
                        <Badge variant="default" className="text-[10px]">Ativa</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">Inativa</Badge>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)} title="Editar">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(m)}
                          title="Excluir"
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

      {submitError ? (
        <p className="text-sm text-destructive">{submitError}</p>
      ) : null}

      <MetaDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSubmit={handleSubmit}
        busy={busy}
      />
    </div>
  );
}
