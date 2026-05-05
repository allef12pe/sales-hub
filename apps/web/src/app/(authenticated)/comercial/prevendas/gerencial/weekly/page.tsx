"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  RefreshCw,
  Search,
  Target,
  Users,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { Skeleton } from "@/shared/ui/skeleton";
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
  useWeeklySdrMetrics,
  type SdrFetchStatus,
} from "@/features/comercial/hooks/use-weekly-sdr-metrics";
import { useUsuarios } from "@/features/comercial/hooks/use-usuarios";
import type { WeeklySdrMetrics } from "@sales-hub/contracts";

// ── Week helpers ──────────────────────────────────────────────────────────

function getCurrentWeekRange(ref: Date = new Date()): { start: string; end: string } {
  const TZ = "America/Sao_Paulo";
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
  });
  const parts = fmt.format(ref).split("-").map(Number);
  const y = parts[0] ?? new Date().getFullYear();
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;

  const wdFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" });
  const wdMap: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  const wd = wdMap[wdFmt.format(ref)] ?? 1;

  function addDays(yy: number, mm: number, dd: number, delta: number) {
    const utc = new Date(Date.UTC(yy, mm - 1, dd));
    utc.setUTCDate(utc.getUTCDate() + delta);
    return {
      y: utc.getUTCFullYear(),
      m: utc.getUTCMonth() + 1,
      d: utc.getUTCDate(),
    };
  }

  const start = addDays(y, m, d, -(wd - 1));
  const end = addDays(start.y, start.m, start.d, 6);
  const pad = (n: number) => String(n).padStart(2, "0");

  return {
    start: `${start.y}-${pad(start.m)}-${pad(start.d)}`,
    end: `${end.y}-${pad(end.m)}-${pad(end.d)}`,
  };
}

// ── Multi-select popover (generic) ────────────────────────────────────────

interface MultiSelectPopoverProps<T extends string> {
  label: string;
  icon?: React.ElementType;
  options: ReadonlyArray<{ id: T; label: string }>;
  selected: T[];
  onChange: (next: T[]) => void;
}

function MultiSelectPopover<T extends string>({
  label,
  icon: Icon,
  options,
  selected,
  onChange,
}: MultiSelectPopoverProps<T>) {
  const [open, setOpen] = useState(false);
  const allSelected = options.length > 0 && selected.length === options.length;
  const partial = selected.length > 0 && !allSelected;

  function toggle(id: T) {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else onChange([...selected, id]);
  }

  function toggleAll() {
    onChange(allSelected ? [] : options.map((o) => o.id));
  }

  const summary =
    selected.length === 0
      ? "Nenhum"
      : allSelected
        ? "Todos"
        : `${selected.length} selecionado${selected.length > 1 ? "s" : ""}`;

  return (
    <div className="relative">
      <button
        className="flex items-center gap-2 h-9 px-3 border border-border/30 rounded-md text-xs hover:bg-muted/30 transition-colors"
        onClick={() => setOpen((p) => !p)}
        type="button"
      >
        {Icon ? <Icon className="h-3.5 w-3.5 text-muted-foreground" /> : null}
        <span className="font-medium">{label}:</span>
        <span className={partial ? "text-primary" : "text-muted-foreground"}>{summary}</span>
        <Filter className="h-3 w-3 opacity-50" />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 z-50 mt-1 w-64 rounded-md border bg-popover shadow-lg p-2 space-y-1 max-h-80 overflow-y-auto">
            <button
              className="w-full text-left text-xs px-2 py-1.5 rounded hover:bg-muted flex items-center gap-2 font-medium"
              onClick={toggleAll}
              type="button"
            >
              <Checkbox checked={allSelected} className="pointer-events-none h-3.5 w-3.5" />
              <span>Todos</span>
            </button>
            <div className="h-px bg-border/30 my-1" />
            {options.map((opt) => (
              <button
                key={opt.id}
                className="w-full text-left text-xs px-2 py-1.5 rounded hover:bg-muted flex items-center gap-2"
                onClick={() => toggle(opt.id)}
                type="button"
              >
                <Checkbox
                  checked={selected.includes(opt.id)}
                  className="pointer-events-none h-3.5 w-3.5"
                />
                <span className="truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

// ── Inline column filter components ──────────────────────────────────────

interface NumericFilterProps {
  label: string;
  min: string;
  max: string;
  onMinChange: (v: string) => void;
  onMaxChange: (v: string) => void;
  onClear: () => void;
}

function NumericColumnFilter({ label, min, max, onMinChange, onMaxChange, onClear }: NumericFilterProps) {
  const [open, setOpen] = useState(false);
  const hasFilter = min !== "" || max !== "";

  return (
    <div className="relative">
      <button
        className={`flex items-center gap-1 text-[10px] uppercase tracking-widest transition-colors ${hasFilter ? "text-primary" : "hover:text-foreground"}`}
        onClick={() => setOpen((p) => !p)}
      >
        {label}
        <Filter className="h-2.5 w-2.5 opacity-50" />
      </button>
      {open ? (
        <div className="absolute top-full left-0 z-50 mt-1 w-36 rounded-md border bg-popover shadow-lg p-2 space-y-2">
          <div>
            <label className="text-[10px] text-muted-foreground">Mín</label>
            <Input
              type="number"
              value={min}
              onChange={(e) => onMinChange(e.target.value)}
              className="h-7 text-xs"
              placeholder="0"
            />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground">Máx</label>
            <Input
              type="number"
              value={max}
              onChange={(e) => onMaxChange(e.target.value)}
              className="h-7 text-xs"
              placeholder="∞"
            />
          </div>
          <div className="flex gap-1">
            <button className="flex-1 text-[10px] text-muted-foreground hover:text-foreground" onClick={onClear}>
              Limpar
            </button>
            <button className="flex-1 text-[10px] text-primary font-medium" onClick={() => setOpen(false)}>
              OK
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ── Table types ───────────────────────────────────────────────────────────

/**
 * Row state used by all 3 tables. Status drives skeleton / data / error rendering.
 *   - pending: queued, not yet started → faint skeleton
 *   - loading: in flight → animated skeleton
 *   - done:    metrics ready → real values
 *   - error:   fetch failed → red row + "Buscar novamente" button
 */
export type EnrichedSdrRow = {
  sdrId: string;
  nome: string;
  status: SdrFetchStatus;
  metrics: WeeklySdrMetrics | null;
  errorMsg: string | null;
};

const FULL_COLS = [
  "SDR", "New Leads", "Tentativas", "Sem Resposta",
  "Lixeira", "Repescagem", "Vai Agendar", "RA", "RR", "Vai Fechar", "WON",
] as const;

const FULL_KEYS: (keyof WeeklySdrMetrics)[] = [
  "nome", "newLeads", "tentativas", "semResposta",
  "lixeira", "repescagem", "vaiAgendar", "ra", "rr", "vaiFechar", "won",
];

// Render helpers — used inside each table to render skeleton/loading/error states.
function SkeletonCells({ count, animated }: { count: number; animated: boolean }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <TableCell key={i} className="px-3 py-2">
          <Skeleton className={`h-4 w-16 ${animated ? "" : "opacity-30"}`} />
        </TableCell>
      ))}
    </>
  );
}

// ── Field-error warning badge (shows fields that failed, retry re-runs full SDR) ──

const FIELD_LABELS: Record<string, string> = {
  newLead: "New Leads",
  tentativas: "Tentativas",
  reuniaoAgendada: "RA",
  reuniaoRealizada: "RR",
  noShow: "No-show",
  semResposta: "Sem Resposta",
  lixeira: "Lixeira",
  repescagem: "Repescagem",
  vaiAgendar: "Vai Agendar",
  vaiFechar: "Vai Fechar",
};

function FieldErrorBadge({
  fieldErrors,
  onRetry,
}: {
  fieldErrors: Record<string, string>;
  onRetry: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const fields = Object.keys(fieldErrors);
  if (fields.length === 0) return null;

  const label = fields.map((f) => FIELD_LABELS[f] ?? f).join(", ");

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        className="ml-1.5 text-amber-500 hover:text-amber-400 transition-colors"
        title={`Campos com falha: ${label}`}
        onClick={() => setOpen((p) => !p)}
      >
        <AlertTriangle className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full left-0 z-50 mb-1 w-52 rounded-md border bg-popover shadow-lg p-3 space-y-2">
            <p className="text-[10px] font-semibold text-amber-500 uppercase tracking-widest">Campos com falha</p>
            <p className="text-[11px] text-muted-foreground">{label}</p>
            <Button
              variant="outline"
              size="sm"
              className="w-full h-7 text-[11px] gap-1"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try { await onRetry(); } finally { setBusy(false); setOpen(false); }
              }}
            >
              <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} />
              Buscar novamente
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}

// ── Retry button for failed rows ──────────────────────────────────────────

function RetryButton({ onRetry }: { onRetry: () => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      className="h-6 px-2 text-[10px] gap-1"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onRetry();
        } finally {
          setBusy(false);
        }
      }}
    >
      <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} />
      Buscar novamente
    </Button>
  );
}

// ── Resultado Geral table ─────────────────────────────────────────────────

function FullTable({
  data,
  onRetrySdr,
}: {
  data: EnrichedSdrRow[];
  onRetrySdr: (sdrId: string) => Promise<void>;
}) {
  const [numFilters, setNumFilters] = useState<Record<string, { min: string; max: string }>>({});

  // Numeric filters apply only to rows with metrics loaded (status === 'done').
  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (row.status !== "done" || !row.metrics) return true; // keep skeleton/error rows visible
      for (const key of FULL_KEYS.slice(1)) {
        const f = numFilters[key as string];
        if (!f) continue;
        const val = row.metrics[key] as number;
        if (f.min !== "" && val < Number(f.min)) return false;
        if (f.max !== "" && val > Number(f.max)) return false;
      }
      return true;
    });
  }, [data, numFilters]);

  const updateNum = (key: string, field: "min" | "max", val: string) => {
    setNumFilters((prev) => ({ ...prev, [key]: { ...(prev[key] ?? { min: "", max: "" }), [field]: val } }));
  };

  const clearNum = (key: string) => {
    setNumFilters((prev) => { const n = { ...prev }; delete n[key]; return n; });
  };

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-border/30 hover:bg-transparent">
            <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
              SDR
            </TableHead>
            {FULL_COLS.slice(1).map((h, i) => {
              const key = FULL_KEYS[i + 1] as string;
              const f = numFilters[key] ?? { min: "", max: "" };
              return (
                <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
                  <NumericColumnFilter
                    label={h}
                    min={f.min}
                    max={f.max}
                    onMinChange={(v) => updateNum(key, "min", v)}
                    onMaxChange={(v) => updateNum(key, "max", v)}
                    onClear={() => clearNum(key)}
                  />
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredData.length === 0 ? (
            <TableRow>
              <TableCell colSpan={FULL_COLS.length} className="text-center text-xs text-muted-foreground py-6">
                Nenhum SDR encontrado.
              </TableCell>
            </TableRow>
          ) : (
            filteredData.map((row) => {
              if (row.status === "error") {
                return (
                  <TableRow key={row.sdrId} className="border-border/20 hover:bg-muted/10 bg-destructive/5">
                    <TableCell className="text-xs font-medium px-3 py-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />
                        <span>{row.nome}</span>
                      </div>
                    </TableCell>
                    <TableCell colSpan={FULL_COLS.length - 1} className="text-xs px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-destructive truncate" title={row.errorMsg ?? undefined}>
                          Falha: {row.errorMsg ?? "erro desconhecido"}
                        </span>
                        <RetryButton onRetry={() => onRetrySdr(row.sdrId)} />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              }
              if (row.status !== "done" || !row.metrics) {
                return (
                  <TableRow key={row.sdrId} className="border-border/20">
                    <TableCell className="text-xs font-medium px-3 py-2 text-muted-foreground">
                      <div className="flex items-center gap-2">
                        {row.status === "loading" ? (
                          <RefreshCw className="h-3 w-3 animate-spin text-primary shrink-0" />
                        ) : null}
                        <span>{row.nome}</span>
                      </div>
                    </TableCell>
                    <SkeletonCells count={FULL_COLS.length - 1} animated={row.status === "loading"} />
                  </TableRow>
                );
              }
              const m = row.metrics;
              const fe = m.fieldErrors ?? {};
              const hasFieldErrors = Object.keys(fe).length > 0;
              return (
                <TableRow key={row.sdrId} className={`border-border/20 hover:bg-muted/10 ${hasFieldErrors ? "bg-amber-500/5" : ""}`}>
                  <TableCell className="text-xs font-medium px-3 py-2">
                    <div className="flex items-center gap-1">
                      <span>{row.nome}</span>
                      {hasFieldErrors ? (
                        <FieldErrorBadge fieldErrors={fe} onRetry={() => onRetrySdr(row.sdrId)} />
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.newLeads}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.tentativas}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.semResposta}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.lixeira}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.repescagem}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.vaiAgendar}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.ra}</TableCell>
                  <TableCell className="text-xs px-3 py-2 text-primary font-bold">{m.rr}</TableCell>
                  <TableCell className="text-xs px-3 py-2">{m.vaiFechar}</TableCell>
                  <TableCell className="text-xs px-3 py-2 text-primary font-bold">{m.won}</TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

// ── RA / No-Show table ────────────────────────────────────────────────────

function RaNoShowTable({
  data,
  onRetrySdr,
}: {
  data: EnrichedSdrRow[];
  onRetrySdr: (sdrId: string) => Promise<void>;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-border/30 hover:bg-transparent">
          {["SDR", "RA", "No-show", "RA/No-show (%)"].map((h) => (
            <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">
              Nenhum SDR encontrado.
            </TableCell>
          </TableRow>
        ) : (
          data.map((row) => {
            if (row.status === "error") {
              return (
                <TableRow key={row.sdrId} className="border-border/20 hover:bg-muted/10 bg-destructive/5">
                  <TableCell className="text-xs font-medium px-3 py-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />
                      <span>{row.nome}</span>
                    </div>
                  </TableCell>
                  <TableCell colSpan={3} className="text-xs px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-destructive truncate" title={row.errorMsg ?? undefined}>
                        Falha: {row.errorMsg ?? "erro desconhecido"}
                      </span>
                      <RetryButton onRetry={() => onRetrySdr(row.sdrId)} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            }
            if (row.status !== "done" || !row.metrics) {
              return (
                <TableRow key={row.sdrId} className="border-border/20">
                  <TableCell className="text-xs font-medium px-3 py-2 text-muted-foreground">
                    <div className="flex items-center gap-2">
                      {row.status === "loading" ? (
                        <RefreshCw className="h-3 w-3 animate-spin text-primary shrink-0" />
                      ) : null}
                      <span>{row.nome}</span>
                    </div>
                  </TableCell>
                  <SkeletonCells count={3} animated={row.status === "loading"} />
                </TableRow>
              );
            }
            const m = row.metrics;
            const noShow = m.noShow;
            const pct = m.ra > 0 ? Math.round((noShow / m.ra) * 1000) / 10 : 0;
            const fe = m.fieldErrors ?? {};
            const hasFieldErrors = Object.keys(fe).length > 0;
            return (
              <TableRow key={row.sdrId} className={`border-border/20 hover:bg-muted/10 ${hasFieldErrors ? "bg-amber-500/5" : ""}`}>
                <TableCell className="text-xs font-medium px-3 py-2">
                  <div className="flex items-center gap-1">
                    <span>{row.nome}</span>
                    {hasFieldErrors ? (
                      <FieldErrorBadge fieldErrors={fe} onRetry={() => onRetrySdr(row.sdrId)} />
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-xs px-3 py-2">{m.ra}</TableCell>
                <TableCell className="text-xs px-3 py-2">{noShow}</TableCell>
                <TableCell className="text-xs px-3 py-2 text-primary font-bold">{pct}%</TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}

// ── Contato Efficiency table ──────────────────────────────────────────────

function ContatoTable({
  data,
  onRetrySdr,
}: {
  data: EnrichedSdrRow[];
  onRetrySdr: (sdrId: string) => Promise<void>;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-border/30 hover:bg-transparent">
          {["SDR", "New Leads", "Tentativas", "Sem Resposta", "Lixeira", "Repescagem", "Vai Agendar"].map((h) => (
            <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-6">
              Nenhum SDR encontrado.
            </TableCell>
          </TableRow>
        ) : (
          data.map((row) => {
            if (row.status === "error") {
              return (
                <TableRow key={row.sdrId} className="border-border/20 hover:bg-muted/10 bg-destructive/5">
                  <TableCell className="text-xs font-medium px-3 py-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />
                      <span>{row.nome}</span>
                    </div>
                  </TableCell>
                  <TableCell colSpan={6} className="text-xs px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-destructive truncate" title={row.errorMsg ?? undefined}>
                        Falha: {row.errorMsg ?? "erro desconhecido"}
                      </span>
                      <RetryButton onRetry={() => onRetrySdr(row.sdrId)} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            }
            if (row.status !== "done" || !row.metrics) {
              return (
                <TableRow key={row.sdrId} className="border-border/20">
                  <TableCell className="text-xs font-medium px-3 py-2 text-muted-foreground">
                    <div className="flex items-center gap-2">
                      {row.status === "loading" ? (
                        <RefreshCw className="h-3 w-3 animate-spin text-primary shrink-0" />
                      ) : null}
                      <span>{row.nome}</span>
                    </div>
                  </TableCell>
                  <SkeletonCells count={6} animated={row.status === "loading"} />
                </TableRow>
              );
            }
            const m = row.metrics;
            const fe = m.fieldErrors ?? {};
            const hasFieldErrors = Object.keys(fe).length > 0;
            return (
              <TableRow key={row.sdrId} className={`border-border/20 hover:bg-muted/10 ${hasFieldErrors ? "bg-amber-500/5" : ""}`}>
                <TableCell className="text-xs font-medium px-3 py-2">
                  <div className="flex items-center gap-1">
                    <span>{row.nome}</span>
                    {hasFieldErrors ? (
                      <FieldErrorBadge fieldErrors={fe} onRetry={() => onRetrySdr(row.sdrId)} />
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-xs px-3 py-2">{m.newLeads}</TableCell>
                <TableCell className="text-xs px-3 py-2">{m.tentativas}</TableCell>
                <TableCell className="text-xs px-3 py-2">{m.semResposta}</TableCell>
                <TableCell className="text-xs px-3 py-2">{m.lixeira}</TableCell>
                <TableCell className="text-xs px-3 py-2">{m.repescagem}</TableCell>
                <TableCell className="text-xs px-3 py-2">{m.vaiAgendar}</TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}

// ── XLSX export ───────────────────────────────────────────────────────────

type CellValue = string | number | null | undefined;

/**
 * Trigger an XLSX download. Uses ExcelJS dynamically imported on demand to keep
 * the lib (~250kb) out of the initial bundle.
 *
 * Styles applied:
 *   - Header row: bold + light gray fill (#D9D9D9) + center align + bottom border
 *   - Data rows: numeric columns right-aligned, text columns left-aligned
 *   - Column widths: auto based on longest cell content (capped 6–40 chars)
 *   - Frozen header row so it stays visible when scrolling
 */
async function downloadXlsx(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: CellValue[][],
) {
  // Dynamic import — avoids shipping ExcelJS in initial bundle.
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Sales Hub";
  wb.created = new Date();

  const ws = wb.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  // Palette
  const HEADER_BG = "FF000000";   // black
  const HEADER_FG = "FFFFFFFF";   // white
  const SDR_BG = "FFFFD966";      // yellow
  const ROW_LIGHT = "FFE7E6E6";   // light gray
  const ROW_DARK = "FFBFBFBF";    // dark gray
  const SDR_FG = "FF000000";      // black text on yellow

  // Header row — black bg, white bold text
  const headerRow = ws.addRow(headers);
  headerRow.height = 24;
  headerRow.alignment = { vertical: "middle", horizontal: "center" };
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: HEADER_FG } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_BG } };
  });

  // Data rows — SDR column yellow+bold, metrics alternating light/dark gray
  rows.forEach((rowData, rowIdx) => {
    const r = ws.addRow(rowData);
    const isDark = rowIdx % 2 === 1; // 0 = light, 1 = dark, alternating
    const metricBg = isDark ? ROW_DARK : ROW_LIGHT;
    r.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      if (colNumber === 1) {
        // SDR column
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SDR_BG } };
        cell.font = { bold: true, color: { argb: SDR_FG } };
        cell.alignment = { vertical: "middle", horizontal: "left" };
      } else {
        // Metric column
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: metricBg } };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      }
    });
  });

  // Column widths from content
  ws.columns.forEach((col, idx) => {
    let maxLen = headers[idx]?.length ?? 10;
    for (const r of rows) {
      const v = r[idx];
      const len = v == null ? 0 : String(v).length;
      if (len > maxLen) maxLen = len;
    }
    col.width = Math.min(40, Math.max(8, maxLen + 2));
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Section header ────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
  onExport,
  exportDisabled,
}: {
  icon: React.ElementType;
  title: string;
  onExport?: () => void;
  exportDisabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-primary">{title}</h3>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground"
          onClick={onExport}
          disabled={exportDisabled || !onExport}
          title="Exportar XLSX"
        >
          <Download className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ── Avatar colors + initials ──────────────────────────────────────────────

const AVATAR_COLORS = [
  "bg-blue-600", "bg-emerald-600", "bg-violet-600", "bg-rose-600",
  "bg-amber-600", "bg-cyan-600", "bg-fuchsia-600", "bg-orange-600",
];

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
}

// ── Metas Modal ───────────────────────────────────────────────────────────

interface SdrMeta { id: string; nome: string; fotoUrl?: string | null }

function MetasModal({ open, onOpenChange, sdrs }: { open: boolean; onOpenChange: (v: boolean) => void; sdrs: SdrMeta[] }) {
  const [selectedSdrs, setSelectedSdrs] = useState<string[]>([]);
  const [metas, setMetas] = useState({ won: "", ra: "", rr: "", noShow: "", semContato: "", newRa: "", rrWon: "", winRate: "" });

  const toggle = (id: string) => setSelectedSdrs((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/30 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <DialogTitle className="text-base font-bold">Configurar Metas de Performance</DialogTitle>
          </div>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden min-h-0">
          {/* Form */}
          <div className="flex-1 p-6 space-y-5 overflow-y-auto">
            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-primary font-bold mb-3">Métricas Operacionais</h4>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Quantidade de Won</label>
                  <Input type="number" placeholder="0" value={metas.won} onChange={(e) => setMetas({ ...metas, won: e.target.value })} className="h-9 text-sm bg-muted/30 border-border/30" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Quantidade de RA</label>
                    <Input type="number" placeholder="0" value={metas.ra} onChange={(e) => setMetas({ ...metas, ra: e.target.value })} className="h-9 text-sm bg-muted/30 border-border/30" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Quantidade de RR</label>
                    <Input type="number" placeholder="0" value={metas.rr} onChange={(e) => setMetas({ ...metas, rr: e.target.value })} className="h-9 text-sm bg-muted/30 border-border/30" />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-primary font-bold mb-3">Taxas de Conversão (%)</h4>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: "noShow", label: "No-Show" },
                    { key: "semContato", label: "Sem Contato" },
                    { key: "newRa", label: "New/Ra" },
                    { key: "rrWon", label: "RR/WON" },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
                      <div className="relative">
                        <Input
                          type="number" placeholder="0.00" step="0.01"
                          value={metas[key as keyof typeof metas]}
                          onChange={(e) => setMetas({ ...metas, [key]: e.target.value })}
                          className="h-9 text-sm bg-muted/30 border-border/30 pr-8"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Win Rate</label>
                  <div className="relative">
                    <Input type="number" placeholder="0.00" step="0.01" value={metas.winRate} onChange={(e) => setMetas({ ...metas, winRate: e.target.value })} className="h-9 text-sm bg-muted/30 border-border/30 pr-8" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SDR selector */}
          <div className="sm:w-[220px] border-t sm:border-t-0 sm:border-l border-border/30 bg-muted/20 p-4 flex flex-col shrink-0 max-h-[200px] sm:max-h-none overflow-y-auto">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-semibold">Selecionar SDRs</span>
            </div>
            <div className="space-y-1 flex-1 overflow-y-auto">
              {sdrs.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">Nenhum SDR disponível.</p>
              ) : (
                sdrs.map((sdr, i) => {
                  const isSelected = selectedSdrs.includes(sdr.id);
                  return (
                    <button
                      key={sdr.id}
                      onClick={() => toggle(sdr.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left ${isSelected ? "bg-muted/40" : "hover:bg-muted/20"}`}
                    >
                      {sdr.fotoUrl ? (
                        <img src={sdr.fotoUrl} alt={sdr.nome} className="h-8 w-8 rounded-full object-cover shrink-0" />
                      ) : (
                        <div className={`h-8 w-8 rounded-full ${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex items-center justify-center text-[10px] font-bold text-white shrink-0`}>
                          {initialsOf(sdr.nome)}
                        </div>
                      )}
                      <span className="text-xs font-medium truncate flex-1">{sdr.nome}</span>
                      <Checkbox checked={isSelected} className="pointer-events-none" />
                    </button>
                  );
                })
              )}
            </div>
            {selectedSdrs.length > 0 ? (
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-3 text-center">
                {selectedSdrs.length} SDR{selectedSdrs.length > 1 ? "s" : ""} selecionado{selectedSdrs.length > 1 ? "s" : ""}
              </p>
            ) : null}
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border/30">
          <DialogClose asChild>
            <Button variant="ghost" size="sm" className="text-xs">Cancelar</Button>
          </DialogClose>
          <Button size="sm" className="text-xs" onClick={() => onOpenChange(false)}>Confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Table-key options ─────────────────────────────────────────────────────

type TableKey = "geral" | "ra" | "contato";
const TABLE_OPTIONS: ReadonlyArray<{ id: TableKey; label: string }> = [
  { id: "geral", label: "Resultado Geral" },
  { id: "ra", label: "RA / No-Show" },
  { id: "contato", label: "Contato Efficiency" },
];

// ── Page ──────────────────────────────────────────────────────────────────

export default function PreVendasWeeklyPage() {
  const [metasOpen, setMetasOpen] = useState(false);
  const [week, setWeek] = useState(() => getCurrentWeekRange());

  // Live UI selection (changed by user, not yet committed)
  const [selectedSdrIds, setSelectedSdrIds] = useState<string[]>([]);
  const [selectedTables, setSelectedTables] = useState<TableKey[]>(["geral", "ra", "contato"]);

  // Snapshot at last "Buscar" click — query reads from these
  const [searchedWeek, setSearchedWeek] = useState<{ start: string; end: string } | null>(null);
  const [searchedSdrIds, setSearchedSdrIds] = useState<string[]>([]);
  const [searchedTables, setSearchedTables] = useState<TableKey[]>([]);
  const [bustToken, setBustToken] = useState(0); // bumped per Buscar click → forces re-fetch

  const { data: usuariosData } = useUsuarios("SDR");

  const sdrOptions = useMemo(
    () =>
      (usuariosData?.data ?? [])
        .filter((u) => u.id != null)
        .map((u) => ({ id: u.id, label: u.nome ?? u.id })),
    [usuariosData],
  );

  const sdrMetas: SdrMeta[] = useMemo(
    () =>
      (usuariosData?.data ?? []).map((u) => ({
        id: u.id,
        nome: u.nome ?? u.id,
        fotoUrl: u.fotoUrl,
      })),
    [usuariosData],
  );

  const queryEnabled = searchedWeek != null && searchedSdrIds.length > 0;
  const {
    statusBySdrId,
    metricsBySdrId,
    errorBySdrId,
    isFetching,
    retrySingleSdr,
  } = useWeeklySdrMetrics({
    weekStart: searchedWeek?.start ?? "",
    weekEnd: searchedWeek?.end ?? "",
    sdrIds: searchedSdrIds,
    enabled: queryEnabled,
    bustToken,
  });

  // Build the row array driven by `searchedSdrIds` order. SDRs not yet
  // fetched render as skeleton rows; errored SDRs show retry button;
  // done SDRs show real metrics. UI updates as each fetch completes.
  const enrichedRows: EnrichedSdrRow[] = useMemo(() => {
    return searchedSdrIds.map((id) => {
      const status: SdrFetchStatus = statusBySdrId.get(id) ?? "pending";
      const metrics = metricsBySdrId.get(id) ?? null;
      const errorMsg = errorBySdrId.get(id) ?? null;
      const sdr = sdrOptions.find((o) => o.id === id);
      const nome = metrics?.nome ?? sdr?.label ?? id;
      return { sdrId: id, nome, status, metrics, errorMsg };
    });
  }, [searchedSdrIds, statusBySdrId, metricsBySdrId, errorBySdrId, sdrOptions]);

  // Progress indicator
  const doneCount = [...statusBySdrId.values()].filter((s) => s === "done" || s === "error").length;
  const totalCount = searchedSdrIds.length;

  const shiftWeek = (delta: number) => {
    const ref = parseISO(week.start);
    ref.setDate(ref.getDate() + delta);
    setWeek(getCurrentWeekRange(ref));
  };

  const onBuscar = () => {
    if (selectedSdrIds.length === 0 || selectedTables.length === 0) return;
    setSearchedWeek(week);
    setSearchedSdrIds([...selectedSdrIds]);
    setSearchedTables([...selectedTables]);
    setBustToken((n) => n + 1); // forces hook re-run even on identical selection
  };

  const weekLabel = `${format(parseISO(week.start), "dd MMM", { locale: ptBR })} – ${format(parseISO(week.end), "dd MMM yyyy", { locale: ptBR })}`;

  const showGeral = searchedTables.includes("geral");
  const showRa = searchedTables.includes("ra");
  const showContato = searchedTables.includes("contato");
  const hasAnyResult = queryEnabled;
  const canSearch = selectedSdrIds.length > 0 && selectedTables.length > 0;

  // ── CSV export handlers ─────────────────────────────────────────────────
  // Each table exports only `done` rows (skeleton/error rows excluded).
  // Filename embeds the searched week range for traceability.
  const weekTag = searchedWeek ? `${searchedWeek.start}_${searchedWeek.end}` : "sem-semana";
  const doneRows = enrichedRows.filter((r) => r.status === "done" && r.metrics);
  const exportDisabled = doneRows.length === 0;

  const exportGeral = () => {
    const headers = ["SDR", "New Leads", "Tentativas", "Sem Resposta", "Lixeira", "Repescagem", "Vai Agendar", "RA", "RR", "Vai Fechar", "WON"];
    const rows = doneRows.map((r) => {
      const m = r.metrics!;
      return [r.nome, m.newLeads, m.tentativas, m.semResposta, m.lixeira, m.repescagem, m.vaiAgendar, m.ra, m.rr, m.vaiFechar, m.won];
    });
    void downloadXlsx(`weekly-resultado-geral-${weekTag}.xlsx`, "Resultado Geral", headers, rows);
  };

  const exportRaNoShow = () => {
    const headers = ["SDR", "RA", "No-show", "RA/No-show (%)"];
    const rows = doneRows.map((r) => {
      const m = r.metrics!;
      const pct = m.ra > 0 ? Math.round((m.noShow / m.ra) * 1000) / 10 : 0;
      return [r.nome, m.ra, m.noShow, pct];
    });
    void downloadXlsx(`weekly-ra-noshow-${weekTag}.xlsx`, "RA - No-show", headers, rows);
  };

  const exportContato = () => {
    const headers = ["SDR", "New Leads", "Tentativas", "Sem Resposta", "Lixeira", "Repescagem", "Vai Agendar"];
    const rows = doneRows.map((r) => {
      const m = r.metrics!;
      return [r.nome, m.newLeads, m.tentativas, m.semResposta, m.lixeira, m.repescagem, m.vaiAgendar];
    });
    void downloadXlsx(`weekly-contato-efficiency-${weekTag}.xlsx`, "Contato Efficiency", headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-foreground tracking-tight">Weekly</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitoramento semanal de conversão e eficiência por SDR.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => setMetasOpen(true)}>
            <Target className="h-3.5 w-3.5" />
            Metas
          </Button>
        </div>
      </div>

      <MetasModal open={metasOpen} onOpenChange={setMetasOpen} sdrs={sdrMetas} />

      {/* Filter toolbar */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div className="flex items-end gap-3 flex-wrap">
              {/* Week */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Semana</span>
                <div className="flex items-center gap-1 border border-border/30 rounded-md px-2 h-9">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => shiftWeek(-7)} aria-label="Semana anterior">
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="text-xs font-medium text-foreground min-w-[140px] text-center">
                    {weekLabel}
                  </span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => shiftWeek(7)} aria-label="Próxima semana">
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* SDRs */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">SDRs</span>
                <MultiSelectPopover
                  label="SDRs"
                  icon={Users}
                  options={sdrOptions}
                  selected={selectedSdrIds}
                  onChange={setSelectedSdrIds}
                />
              </div>

              {/* Tables */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Tabelas</span>
                <MultiSelectPopover
                  label="Tabelas"
                  icon={BarChart3}
                  options={TABLE_OPTIONS}
                  selected={selectedTables}
                  onChange={setSelectedTables}
                />
              </div>
            </div>

            <Button
              size="sm"
              className="gap-2 text-xs h-9"
              disabled={!canSearch || isFetching}
              onClick={onBuscar}
            >
              <Search className={`h-3.5 w-3.5 ${isFetching ? "animate-pulse" : ""}`} />
              {isFetching ? "Buscando…" : "Buscar"}
            </Button>
          </div>

          {!canSearch ? (
            <p className="text-[11px] text-muted-foreground mt-3">
              Selecione ao menos um SDR e uma tabela para buscar.
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Empty state — before first search */}
      {!hasAnyResult ? (
        <Card className="border-border/30 border-dashed">
          <CardContent className="p-12 text-center">
            <BarChart3 className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">Nenhum dado carregado.</p>
            <p className="text-xs text-muted-foreground mt-1">
              Configure os filtros acima e clique em <strong>Buscar</strong>.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Progress indicator */}
          {isFetching ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <RefreshCw className="h-3 w-3 animate-spin text-primary" />
              <span>
                Buscando SDR {doneCount + 1} de {totalCount}…
              </span>
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">
              {doneCount} de {totalCount} SDRs carregados.
            </div>
          )}

          {/* Resultado Geral */}
          {showGeral ? (
            <Card className="border-border/30">
              <CardContent className="p-4">
                <SectionHeader
                  icon={BarChart3}
                  title="Resultado Geral"
                  onExport={exportGeral}
                  exportDisabled={exportDisabled}
                />
                <FullTable data={enrichedRows} onRetrySdr={retrySingleSdr} />
              </CardContent>
            </Card>
          ) : null}

          {/* Grid bottom */}
          {showRa || showContato ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {showRa ? (
                <Card className="border-border/30">
                  <CardContent className="p-4">
                    <SectionHeader
                      icon={BarChart3}
                      title="RA / No-show"
                      onExport={exportRaNoShow}
                      exportDisabled={exportDisabled}
                    />
                    <RaNoShowTable data={enrichedRows} onRetrySdr={retrySingleSdr} />
                  </CardContent>
                </Card>
              ) : null}

              {showContato ? (
                <Card className="border-border/30">
                  <CardContent className="p-4">
                    <SectionHeader
                      icon={BarChart3}
                      title="Contato Efficiency"
                      onExport={exportContato}
                      exportDisabled={exportDisabled}
                    />
                    <ContatoTable data={enrichedRows} onRetrySdr={retrySingleSdr} />
                  </CardContent>
                </Card>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
