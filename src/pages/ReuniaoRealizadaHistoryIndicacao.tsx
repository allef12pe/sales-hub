import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  Clock, Inbox, Building2, User, Phone, MessageSquare, RefreshCw, ArrowLeft,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface LeadEntry {
  id: number;
  lead_number: number | null;
  observacao: string | null;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  empresa: string | null;
}

interface SubmissionEntry {
  id: number;
  sdr_nome: string;
  closer_nome: string;
  nutshell_number: string | null;
  lead_nome: string | null;
  lead_empresa: string | null;
  created_at: string;
  leads: LeadEntry[];
}

export default function ReuniaoRealizadaHistoryIndicacao() {
  const { user, loading: authLoading } = useAuth();
  const [entries, setEntries] = useState<SubmissionEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchHistory = async () => {
    if (!user?.nutshellId) return;
    const _closer_id = user.nutshellId;
    try {
      const { data, error } = await supabase.rpc("get_referral_history_by_closer" as any, { _closer_id });
      if (error) {
        console.error("Error fetching history:", error);
        setEntries([]);
        return;
      }
      const parsed = Array.isArray(data) ? (data as unknown as SubmissionEntry[]) : [];
      setEntries(parsed.filter((e) => e.leads && e.leads.length > 0));
    } catch (err) {
      console.error("Error fetching history:", err);
      setEntries([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchHistory();
  };

  useEffect(() => {
    if (!user?.nutshellId) {
      if (!authLoading) setIsLoading(false);
      return;
    }
    setIsLoading(true);
    fetchHistory();
  }, [user?.nutshellId, authLoading]);

  const filtered = useMemo(() => {
    if (!search.trim()) return entries;
    const q = search.toLowerCase();
    return entries.filter((e) => {
      const haystack = [
        e.sdr_nome,
        e.closer_nome,
        e.nutshell_number,
        e.lead_nome,
        e.lead_empresa,
        ...e.leads.map((l) => l.nome),
        ...e.leads.map((l) => l.empresa),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggle = (i: number) => setExpandedIndex(expandedIndex === i ? null : i);

  const fieldClass =
    "h-11 w-full rounded-xl border border-input bg-secondary px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors";

  const loading = authLoading || isLoading;

  return (
    <div className="flex-1 overflow-auto pb-12">
      <div className="mx-auto max-w-3xl px-4 pt-6">
        <Link to="/reuniao-realizada" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>
        <h1 className="mb-6 text-lg font-bold text-foreground">Histórico de Indicações</h1>

        {/* Search + Refresh */}
        <div className="mb-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className={`${fieldClass} pl-11`}
              placeholder="Buscar por empresa, closer, SDR ou indicador…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
            title="Atualizar"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Count */}
        {!loading && filtered.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              {filtered.length} registro{filtered.length !== 1 ? "s" : ""}
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5">
                <Skeleton className="mb-2 h-4 w-32" />
                <Skeleton className="mb-1 h-5 w-48" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Inbox className="mb-3 h-12 w-12 opacity-40" />
            <p className="text-sm font-medium">
              {entries.length === 0
                ? "Nenhum envio encontrado."
                : "Nenhum resultado para essa busca."}
            </p>
          </div>
        )}

        {/* Cards */}
        {!loading && (
          <div className="flex flex-col gap-4">
            {paged.map((entry, i) => {
              const globalIndex = (safePage - 1) * pageSize + i;
              const isOpen = expandedIndex === globalIndex;
              const date = (() => {
                try {
                  return format(new Date(entry.created_at), "dd/MM/yyyy 'às' HH:mm");
                } catch {
                  return entry.created_at;
                }
              })();

              const pendingCount = entry.leads.filter((l) => l.lead_number == null).length;

              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => toggle(globalIndex)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        {date}
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        {entry.sdr_nome || "SDR"} → {entry.closer_nome || "Closer"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Indicador: {entry.lead_nome || "—"} {entry.lead_empresa ? `(${entry.lead_empresa})` : ""}
                      </p>
                      {entry.nutshell_number && (
                        <p className="text-xs text-muted-foreground">
                          Nutshell: #{entry.nutshell_number}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant="secondary" className="text-xs">
                          {entry.leads.length} lead{entry.leads.length !== 1 ? "s" : ""}
                        </Badge>
                        {pendingCount > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {pendingCount} pendente{pendingCount !== 1 ? "s" : ""}
                          </Badge>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-border px-5 pb-5 pt-4">
                      <div className="space-y-3">
                        {entry.leads.map((lead, li) => {
                          const isPending = lead.lead_number == null;

                          return (
                            <div
                              key={lead.id ?? li}
                              className={`relative overflow-hidden rounded-xl border p-4 transition-all ${
                                isPending
                                  ? "border-red-500/40 bg-card"
                                  : "border-border bg-card"
                              }`}
                            >
                              <div
                                className={`absolute inset-y-0 left-0 w-1 ${
                                  isPending ? "bg-red-500" : "bg-emerald-500"
                                }`}
                              />

                              <div className="mb-3 flex items-center justify-between pl-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                  Lead {li + 1}
                                </p>
                                {isPending ? (
                                  <Badge variant="destructive" className="text-[11px] font-medium">
                                    Pendente: Ainda não processado no CRM
                                  </Badge>
                                ) : (
                                  <Badge className="border-emerald-500/30 bg-emerald-500/15 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/25">
                                    Processado
                                  </Badge>
                                )}
                              </div>
                              <div className="grid gap-2 pl-3 text-sm">
                                {lead.lead_number != null && (
                                  <Row icon={<Building2 className="h-3.5 w-3.5" />} label="Número da Lead" value={`#${lead.lead_number}`} />
                                )}
                                <Row icon={<User className="h-3.5 w-3.5" />} label="Contato" value={lead.nome} />
                                <Row icon={<Phone className="h-3.5 w-3.5" />} label="Telefone" value={lead.telefone} />
                                {lead.observacao && (
                                  <Row icon={<MessageSquare className="h-3.5 w-3.5" />} label="Observações" value={lead.observacao} />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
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

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
      <span className="shrink-0 font-medium text-muted-foreground">{label}:</span>
      {value?.startsWith("#") ? (
        <a target="_blank" rel="noopener noreferrer" href={`https://app.nutshell.com/lead/${value.replace("#", "")}`} className="text-foreground underline">
          {value || "—"}
        </a>
      ) : (
        <span className="text-foreground">{value || "—"}</span>
      )}
    </div>
  );
}
