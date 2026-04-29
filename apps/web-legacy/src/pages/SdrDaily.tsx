import { useState, useMemo } from "react";
import { BarChart3, ChevronLeft, ChevronRight, Download, Filter, Target, Users } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TextColumnFilter, NumericColumnFilter } from "@/components/comercial/ColumnFilters";
import { useUsuarios, type Usuario } from "@/hooks/useUsuarios";
import { useWeeklyMetrics, type WeeklySdrMetrics } from "@/hooks/useWeeklyMetrics";
import { getCurrentWeekRange } from "@/lib/weekRange";

// ============================================================================
// Tipos
// ============================================================================

interface SdrRow {
  sdrId: number;
  sdr: string;
  newLeads: number;
  tentativas: number;
  semResposta: number;
  lixeira: number;
  repescagem: number;
  vaiAgendar: number;
  ra: number;
  rr: number;
  vaiFechar: number;
  won: number;
}

interface RaNoShowRow {
  sdrId: number;
  sdr: string;
  ra: number;
  noShow: number;
  pct: number;
}

// ============================================================================
// Helpers — sem duplicar lógica; produz linhas zeradas a partir dos SDRs reais
// (Etapa 2 substituirá esses zeros pelas fontes Nutshell/Supabase)
// ============================================================================

const buildSdrRow = (u: Usuario, m?: WeeklySdrMetrics): SdrRow => ({
  sdrId: u.id,
  sdr: u.nome,
  newLeads: m?.newLeads ?? 0,
  tentativas: m?.tentativas ?? 0,
  semResposta: m?.semResposta ?? 0,
  lixeira: m?.lixeira ?? 0,
  repescagem: m?.repescagem ?? 0,
  vaiAgendar: m?.vaiAgendar ?? 0,
  ra: m?.ra ?? 0,
  rr: m?.rr ?? 0,
  vaiFechar: m?.vaiFechar ?? 0,
  won: m?.won ?? 0,
});

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-violet-600",
  "bg-rose-600",
  "bg-amber-600",
  "bg-cyan-600",
  "bg-fuchsia-600",
  "bg-orange-600",
];

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

// ============================================================================
// UI
// ============================================================================

const SectionHeader = ({ icon: Icon, title }: { icon: React.ElementType; title: string }) => (
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
    </div>
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
        <Filter className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
        <Download className="h-3.5 w-3.5" />
      </Button>
    </div>
  </div>
);

const FULL_COLS = [
  "SDR",
  "New Leads",
  "Tentativas",
  "Sem Resposta",
  "Lixeira",
  "Repescagem",
  "Vai Agendar",
  "RA",
  "RR",
  "Vai Fechar",
  "WON",
] as const;

const FULL_KEYS: (keyof SdrRow)[] = [
  "sdr",
  "newLeads",
  "tentativas",
  "semResposta",
  "lixeira",
  "repescagem",
  "vaiAgendar",
  "ra",
  "rr",
  "vaiFechar",
  "won",
];

const FullTable = ({ data, loading }: { data: SdrRow[]; loading: boolean }) => {
  const allSdrs = useMemo(() => [...new Set(data.map((r) => r.sdr))], [data]);
  const [sdrFilter, setSdrFilter] = useState<string[]>([]);
  const [numFilters, setNumFilters] = useState<Record<string, { min: string; max: string }>>({});

  // Mantém o filtro sincronizado com SDRs disponíveis (default: todos selecionados)
  const effectiveSdrFilter = sdrFilter.length === 0 ? allSdrs : sdrFilter;

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (!effectiveSdrFilter.includes(row.sdr)) return false;
      for (const key of FULL_KEYS.slice(1)) {
        const f = numFilters[key];
        if (!f) continue;
        const val = row[key] as number;
        if (f.min !== "" && val < Number(f.min)) return false;
        if (f.max !== "" && val > Number(f.max)) return false;
      }
      return true;
    });
  }, [data, effectiveSdrFilter, numFilters]);

  const updateNum = (key: string, field: "min" | "max", val: string) => {
    setNumFilters((prev) => ({ ...prev, [key]: { ...(prev[key] || { min: "", max: "" }), [field]: val } }));
  };

  const clearNum = (key: string) => {
    setNumFilters((prev) => {
      const n = { ...prev };
      delete n[key];
      return n;
    });
  };

  return (
    <Table>
      <TableHeader>
        <TableRow className="border-border/30 hover:bg-transparent">
          <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
            <TextColumnFilter label="SDR" options={allSdrs} selected={effectiveSdrFilter} onSelectionChange={setSdrFilter} />
          </TableHead>
          {FULL_COLS.slice(1).map((h, i) => {
            const key = FULL_KEYS[i + 1];
            const f = numFilters[key] || { min: "", max: "" };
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
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <TableRow key={i} className="border-border/20">
              {FULL_COLS.map((c) => (
                <TableCell key={c} className="px-3 py-2">
                  <Skeleton className="h-4 w-16" />
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : filteredData.length === 0 ? (
          <TableRow>
            <TableCell colSpan={FULL_COLS.length} className="text-center text-xs text-muted-foreground py-6">
              Nenhum SDR encontrado.
            </TableCell>
          </TableRow>
        ) : (
          filteredData.map((row) => (
            <TableRow key={row.sdrId} className="border-border/20 hover:bg-muted/10">
              <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.newLeads}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.tentativas}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.semResposta}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.lixeira}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.repescagem}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.vaiAgendar}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.ra}</TableCell>
              <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.rr}</TableCell>
              <TableCell className="text-xs px-3 py-2">{row.vaiFechar}</TableCell>
              <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.won}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
};

const MetasModal = ({
  open,
  onOpenChange,
  sdrs,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  sdrs: Usuario[];
}) => {
  const [selectedSdrs, setSelectedSdrs] = useState<number[]>([]);
  const [metas, setMetas] = useState({
    won: "",
    ra: "",
    rr: "",
    noShow: "",
    semContato: "",
    newRa: "",
    rrWon: "",
    winRate: "",
  });

  const toggleSdr = (id: number) => {
    setSelectedSdrs((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const selectedCount = selectedSdrs.length;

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
          {/* Left: Form fields */}
          <div className="flex-1 p-6 space-y-5 overflow-y-auto">
            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-primary font-bold mb-3">
                Métricas Operacionais
              </h4>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Quantidade de Won</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={metas.won}
                    onChange={(e) => setMetas({ ...metas, won: e.target.value })}
                    className="h-9 text-sm bg-muted/30 border-border/30"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Quantidade de RA</label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={metas.ra}
                      onChange={(e) => setMetas({ ...metas, ra: e.target.value })}
                      className="h-9 text-sm bg-muted/30 border-border/30"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Quantidade de RR</label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={metas.rr}
                      onChange={(e) => setMetas({ ...metas, rr: e.target.value })}
                      className="h-9 text-sm bg-muted/30 border-border/30"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-primary font-bold mb-3">
                Taxas de Conversão (%)
              </h4>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">No-Show</label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={metas.noShow}
                        onChange={(e) => setMetas({ ...metas, noShow: e.target.value })}
                        className="h-9 text-sm bg-muted/30 border-border/30 pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Sem Contato</label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={metas.semContato}
                        onChange={(e) => setMetas({ ...metas, semContato: e.target.value })}
                        className="h-9 text-sm bg-muted/30 border-border/30 pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">New/Ra</label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={metas.newRa}
                        onChange={(e) => setMetas({ ...metas, newRa: e.target.value })}
                        className="h-9 text-sm bg-muted/30 border-border/30 pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">RR/WON</label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={metas.rrWon}
                        onChange={(e) => setMetas({ ...metas, rrWon: e.target.value })}
                        className="h-9 text-sm bg-muted/30 border-border/30 pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Win Rate</label>
                  <div className="relative">
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.01"
                      value={metas.winRate}
                      onChange={(e) => setMetas({ ...metas, winRate: e.target.value })}
                      className="h-9 text-sm bg-muted/30 border-border/30 pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: SDR selector */}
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
                      onClick={() => toggleSdr(sdr.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left ${
                        isSelected ? "bg-muted/40" : "hover:bg-muted/20"
                      }`}
                    >
                      {sdr.photoUrl ? (
                        <img
                          src={sdr.photoUrl}
                          alt={sdr.nome}
                          className="h-8 w-8 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div
                          className={`h-8 w-8 rounded-full ${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex items-center justify-center text-[10px] font-bold text-white shrink-0`}
                        >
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
            {selectedCount > 0 && (
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-3 text-center">
                {selectedCount} SDR{selectedCount > 1 ? "s" : ""} selecionado{selectedCount > 1 ? "s" : ""} para atualização
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border/30">
          <DialogClose asChild>
            <Button variant="ghost" size="sm" className="text-xs">
              Cancelar
            </Button>
          </DialogClose>
          <Button size="sm" className="text-xs" onClick={() => onOpenChange(false)}>
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================================================
// Página
// ============================================================================

const SdrDaily = () => {
  const [metasOpen, setMetasOpen] = useState(false);
  const { data: sdrs, isLoading: loadingSdrs } = useUsuarios("SDR");

  // Semana atual (segunda → domingo, UTC-3) — controlada para permitir navegação
  const [week, setWeek] = useState(() => getCurrentWeekRange());

  const shiftWeek = (deltaDays: number) => {
    const ref = parseISO(week.start);
    ref.setDate(ref.getDate() + deltaDays);
    setWeek(getCurrentWeekRange(ref));
  };

  const sdrList = sdrs ?? [];
  const { data: metrics, isLoading: loadingMetrics } = useWeeklyMetrics(
    sdrList,
    week.start,
    week.end,
  );

  const isLoading = loadingSdrs || loadingMetrics;

  const metricsBySdr = useMemo(() => {
    const map = new Map<number, WeeklySdrMetrics>();
    (metrics ?? []).forEach((m) => map.set(m.sdrId, m));
    return map;
  }, [metrics]);

  const rows: SdrRow[] = useMemo(
    () => sdrList.map((u) => buildSdrRow(u, metricsBySdr.get(u.id))),
    [sdrList, metricsBySdr],
  );

  // RA/No-show derivado: no-show = RA - RR (clampeado ≥ 0)
  const raNoShowRows: RaNoShowRow[] = useMemo(
    () =>
      rows.map((r) => {
        const noShow = Math.max(0, r.ra - r.rr);
        const pct = r.ra > 0 ? Math.round((noShow / r.ra) * 1000) / 10 : 0;
        return { sdrId: r.sdrId, sdr: r.sdr, ra: r.ra, noShow, pct };
      }),
    [rows],
  );

  const weekLabel = `${format(parseISO(week.start), "dd MMM", { locale: ptBR })} – ${format(parseISO(week.end), "dd MMM yyyy", { locale: ptBR })}`;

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
          <div className="flex items-center gap-1 border border-border/30 rounded-md px-2 h-9">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => shiftWeek(-7)}
              aria-label="Semana anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs font-medium text-foreground min-w-[140px] text-center">
              {weekLabel}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => shiftWeek(7)}
              aria-label="Próxima semana"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => setMetasOpen(true)}>
            <Target className="h-3.5 w-3.5" />
            Metas
          </Button>
        </div>
      </div>

      <MetasModal open={metasOpen} onOpenChange={setMetasOpen} sdrs={sdrList} />

      {/* Resultado Geral */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <SectionHeader icon={BarChart3} title="Resultado Geral" />
          <FullTable data={rows} loading={isLoading} />
        </CardContent>
      </Card>

      {/* Volume de Leads */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <SectionHeader icon={BarChart3} title="Volume de Leads" />
          <FullTable data={rows} loading={isLoading} />
        </CardContent>
      </Card>

      {/* Grid 2 colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RA / No-show */}
        <Card className="border-border/30">
          <CardContent className="p-4">
            <SectionHeader icon={BarChart3} title="RA / No-show" />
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
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i} className="border-border/20">
                      {Array.from({ length: 4 }).map((_, j) => (
                        <TableCell key={j} className="px-3 py-2">
                          <Skeleton className="h-4 w-16" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : raNoShowRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">
                      Nenhum SDR encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  raNoShowRows.map((row) => (
                    <TableRow key={row.sdrId} className="border-border/20 hover:bg-muted/10">
                      <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.ra}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.noShow}</TableCell>
                      <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.pct}%</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Contato Efficiency */}
        <Card className="border-border/30">
          <CardContent className="p-4">
            <SectionHeader icon={BarChart3} title="Contato Efficiency" />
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
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i} className="border-border/20">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j} className="px-3 py-2">
                          <Skeleton className="h-4 w-16" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-6">
                      Nenhum SDR encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.sdrId} className="border-border/20 hover:bg-muted/10">
                      <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.newLeads}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.tentativas}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.semResposta}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.lixeira}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.repescagem}</TableCell>
                      <TableCell className="text-xs px-3 py-2">{row.vaiAgendar}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SdrDaily;
