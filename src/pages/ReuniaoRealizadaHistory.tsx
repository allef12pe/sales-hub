import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import {
  Search, Clock, Building2, ArrowRight, RefreshCw, Inbox,
  ChevronLeft, ChevronRight, CalendarIcon, X, Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface RREntry {
  id: number;
  created_at: string;
  lead_number: number | null;
  data_realizada: string | null;
  sdr_nome: string | null;
  closer_nome: string | null;
  nome_lead: string | null;
  empresa_lead: string | null;
  fechou: boolean | null;
  confianca: number | null;
  stage_lead: string | null;
  fez_alinhamento: boolean | null;
  confirmou_bant: boolean | null;
  verificou_decisores: boolean | null;
  soluciona_dor: string | null;
  detalhes_dor: string | null;
  porposta_descricao: string | null;
  valor_proposta: string | null;
  produto: string | null;
  descricao_cliente: string | null;
  objecao_retorno: string | null;
  marcou_retorno: boolean | null;
  data_retorno: string | null;
  leads: { id: number; lead_number: number | null; observacao: string | null }[];
}

const fieldClass =
  "h-11 w-full rounded-xl border border-input bg-secondary px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors";

function BoolBadge({ value, trueLabel = "Sim", falseLabel = "Não" }: { value: boolean; trueLabel?: string; falseLabel?: string }) {
  return value ? (
    <Badge className="border-emerald-500/30 bg-emerald-500/15 text-emerald-400 text-[11px] font-medium hover:bg-emerald-500/25">
      {trueLabel}
    </Badge>
  ) : (
    <Badge variant="destructive" className="text-[11px] font-medium">
      {falseLabel}
    </Badge>
  );
}

export default function ReuniaoRealizadaHistory() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [entries, setEntries] = useState<RREntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [filterSdr, setFilterSdr] = useState("");
  const [filterLead, setFilterLead] = useState("");
  const [filterDate, setFilterDate] = useState<DateRange | undefined>();
  const [filterStatus, setFilterStatus] = useState("all");

  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user?.nutshellId) return;
    try {
      const { data, error } = await supabase.rpc("get_rr_history_by_closer", {
        _closer_id: Number(user.nutshellId),
      });
      if (error) throw error;
      const parsed = (Array.isArray(data) ? data : []) as unknown as RREntry[];
      setEntries(parsed);
    } catch (err) {
      console.error("Erro ao buscar histórico RR:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.nutshellId]);

  useEffect(() => {
    if (!user?.nutshellId) {
      setIsLoading(false);
      return;
    }
    fetchData();
  }, [fetchData, user?.nutshellId]);

  const filtered = useMemo(() => {
    let data = entries;
    if (filterSdr.trim()) {
      const q = filterSdr.toLowerCase();
      data = data.filter((e) => (e.sdr_nome ?? "").toLowerCase().includes(q));
    }
    if (filterLead.trim()) {
      data = data.filter((e) => String(e.lead_number ?? "").includes(filterLead.trim()));
    }
    if (filterDate?.from) {
      const from = new Date(filterDate.from);
      from.setHours(0, 0, 0, 0);
      const to = filterDate.to ? new Date(filterDate.to) : new Date(from);
      to.setHours(23, 59, 59, 999);
      data = data.filter((e) => {
        const d = new Date(e.created_at);
        return d >= from && d <= to;
      });
    }
    if (filterStatus === "closed") {
      data = data.filter((e) => e.fechou === true);
    } else if (filterStatus === "open") {
      data = data.filter((e) => !e.fechou);
    }
    return data;
  }, [entries, filterSdr, filterLead, filterDate, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchData();
  };

  const updateFilter = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => (v: T) => {
    setter(v);
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto pb-12">
        <div className="mx-auto max-w-3xl px-4 pt-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto pb-12">
      <div className="mx-auto max-w-3xl px-4 pt-6">
        <Link to="/reuniao-realizada" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>
        {/* Filters */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className={`${fieldClass} pl-10`}
              placeholder="SDR"
              value={filterSdr}
              onChange={(e) => updateFilter(setFilterSdr)(e.target.value)}
            />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className={`${fieldClass} pl-10`}
              placeholder="Nº da Lead"
              value={filterLead}
              onChange={(e) => updateFilter(setFilterLead)(e.target.value)}
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "h-11 w-full rounded-xl border-input bg-secondary text-sm font-normal min-w-0 overflow-hidden",
                  !filterDate?.from && "text-muted-foreground",
                  filterDate?.from ? "justify-between px-3" : "justify-start"
                )}
              >
                <div className="flex items-center gap-2 min-w-0 truncate">
                  <CalendarIcon className="h-4 w-4 shrink-0" />
                  <span className="truncate text-xs">
                    {filterDate?.from ? (
                      filterDate.to
                        ? `${format(filterDate.from, "dd/MM/yy")} – ${format(filterDate.to, "dd/MM/yy")}`
                        : format(filterDate.from, "dd/MM/yyyy")
                    ) : (
                      "Período"
                    )}
                  </span>
                </div>
                {filterDate?.from && (
                  <X
                    className="h-3.5 w-3.5 shrink-0 opacity-50 hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateFilter(setFilterDate)(undefined);
                    }}
                  />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start" side="bottom" avoidCollisions collisionPadding={16}>
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={filterDate?.from}
                selected={filterDate}
                onSelect={(range) => updateFilter(setFilterDate)(range)}
                numberOfMonths={2}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
          <Select value={filterStatus} onValueChange={updateFilter(setFilterStatus)}>
            <SelectTrigger className="h-11 rounded-xl border-input bg-secondary">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="closed">Fechou</SelectItem>
              <SelectItem value="open">Não fechou</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Refresh + Clear filters */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {filtered.length} registro{filtered.length !== 1 ? "s" : ""}
            </p>
            {(filterSdr || filterLead || filterDate || filterStatus !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setFilterSdr("");
                  setFilterLead("");
                  setFilterDate(undefined);
                  setFilterStatus("all");
                  setCurrentPage(1);
                }}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-3 w-3" />
                Limpar filtros
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-input bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
            title="Atualizar"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Empty */}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Inbox className="mb-3 h-12 w-12 opacity-40" />
            <p className="text-sm font-medium">Nenhum resultado encontrado.</p>
          </div>
        )}

        {/* Cards */}
        <div className="flex flex-col gap-3">
          {paged.map((entry) => {
            const date = (() => {
              try {
                return format(new Date(entry.created_at), "dd/MM/yyyy 'às' HH:mm");
              } catch {
                return entry.created_at;
              }
            })();

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => navigate(`/reuniao-realizada/history/${entry.id}`, { state: { entry } })}
                className="flex w-full items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 text-left transition-shadow hover:shadow-md hover:border-primary/30"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {date}
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {entry.sdr_nome ?? "—"} → {entry.closer_nome ?? "—"}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Building2 className="h-3 w-3" />
                    Lead #{entry.lead_number ?? "—"} · {entry.empresa_lead ?? "—"}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <BoolBadge value={entry.fechou === true} trueLabel="Fechou" falseLabel="Não fechou" />
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Exibir</span>
              <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}>
                <SelectTrigger className="h-9 w-[72px] rounded-lg border-input bg-secondary text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span>por página</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-input bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[100px] text-center text-sm text-muted-foreground">
                Página {safePage} de {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-input bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
