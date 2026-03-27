import { useState, useMemo } from "react";
import { BarChart3, Download, Filter, Target, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
const RESULTADO_GERAL = [
  { sdr: "Alex Thompson", newLeads: 45, tentativas: 120, semResposta: 30, lixeira: 5, repescagem: 8, vaiAgendar: 12, ra: 10, rr: 7, vaiFechar: 4, won: 2 },
  { sdr: "Sarah Miller", newLeads: 38, tentativas: 95, semResposta: 22, lixeira: 3, repescagem: 6, vaiAgendar: 15, ra: 12, rr: 9, vaiFechar: 5, won: 3 },
  { sdr: "Lucas Silva", newLeads: 52, tentativas: 140, semResposta: 35, lixeira: 7, repescagem: 10, vaiAgendar: 18, ra: 14, rr: 11, vaiFechar: 6, won: 4 },
];

const VOLUME_LEADS = [
  { sdr: "Alex Thompson", newLeads: 30, tentativas: 88, semResposta: 18, lixeira: 4, repescagem: 5, vaiAgendar: 9, ra: 7, rr: 5, vaiFechar: 3, won: 1 },
  { sdr: "Sarah Miller", newLeads: 25, tentativas: 72, semResposta: 15, lixeira: 2, repescagem: 4, vaiAgendar: 11, ra: 9, rr: 6, vaiFechar: 4, won: 2 },
  { sdr: "Lucas Silva", newLeads: 40, tentativas: 110, semResposta: 28, lixeira: 6, repescagem: 8, vaiAgendar: 14, ra: 11, rr: 8, vaiFechar: 5, won: 3 },
];

const RA_NOSHOW = [
  { sdr: "Alex Thompson", ra: 10, noShow: 3, pct: 70 },
  { sdr: "Sarah Miller", ra: 12, noShow: 3, pct: 75 },
  { sdr: "Lucas Silva", ra: 14, noShow: 3, pct: 78.6 },
];

const CONTATO_EFF = [
  { sdr: "Alex Thompson", newLeads: 45, tentativas: 120, semResposta: 30, lixeira: 5, repescagem: 8, vaiAgendar: 12 },
  { sdr: "Sarah Miller", newLeads: 38, tentativas: 95, semResposta: 22, lixeira: 3, repescagem: 6, vaiAgendar: 15 },
  { sdr: "Lucas Silva", newLeads: 52, tentativas: 140, semResposta: 35, lixeira: 7, repescagem: 10, vaiAgendar: 18 },
];

const MOCK_SDRS = [
  { id: "1", name: "Alex Thompson", avatar: "AT" },
  { id: "2", name: "Sarah Miller", avatar: "SM" },
  { id: "3", name: "Lucas Silva", avatar: "LS" },
  { id: "4", name: "Isabella Rossi", avatar: "IR" },
  { id: "5", name: "Marcus Chen", avatar: "MC" },
];

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-violet-600",
  "bg-rose-600",
  "bg-amber-600",
];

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

const FULL_COLS = ["SDR", "New Leads", "Tentativas", "Sem Resposta", "Lixeira", "Repescagem", "Vai Agendar", "RA", "RR", "Vai Fechar", "WON"] as const;
const FULL_KEYS: (keyof typeof RESULTADO_GERAL[0])[] = ["sdr", "newLeads", "tentativas", "semResposta", "lixeira", "repescagem", "vaiAgendar", "ra", "rr", "vaiFechar", "won"];

const FullTable = ({ data }: { data: typeof RESULTADO_GERAL }) => {
  const allSdrs = useMemo(() => [...new Set(data.map((r) => r.sdr))], [data]);
  const [sdrFilter, setSdrFilter] = useState<string[]>([...allSdrs]);
  const [numFilters, setNumFilters] = useState<Record<string, { min: string; max: string }>>({});

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (!sdrFilter.includes(row.sdr)) return false;
      for (const key of FULL_KEYS.slice(1)) {
        const f = numFilters[key];
        if (!f) continue;
        const val = row[key] as number;
        if (f.min !== "" && val < Number(f.min)) return false;
        if (f.max !== "" && val > Number(f.max)) return false;
      }
      return true;
    });
  }, [data, sdrFilter, numFilters]);

  const updateNum = (key: string, field: "min" | "max", val: string) => {
    setNumFilters((prev) => ({ ...prev, [key]: { ...prev[key] || { min: "", max: "" }, [field]: val } }));
  };

  const clearNum = (key: string) => {
    setNumFilters((prev) => { const n = { ...prev }; delete n[key]; return n; });
  };

  return (
    <Table>
      <TableHeader>
        <TableRow className="border-border/30 hover:bg-transparent">
          <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
            <TextColumnFilter label="SDR" options={allSdrs} selected={sdrFilter} onSelectionChange={setSdrFilter} />
          </TableHead>
          {FULL_COLS.slice(1).map((h, i) => {
            const key = FULL_KEYS[i + 1];
            const f = numFilters[key] || { min: "", max: "" };
            return (
              <TableHead key={h} className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium h-8 px-3">
                <NumericColumnFilter label={h} min={f.min} max={f.max} onMinChange={(v) => updateNum(key, "min", v)} onMaxChange={(v) => updateNum(key, "max", v)} onClear={() => clearNum(key)} />
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredData.map((row) => (
          <TableRow key={row.sdr} className="border-border/20 hover:bg-muted/10">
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
        ))}
      </TableBody>
    </Table>
  );
};

const MetasModal = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const [selectedSdrs, setSelectedSdrs] = useState<string[]>([]);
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

  const toggleSdr = (id: string) => {
    setSelectedSdrs((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const selectedCount = selectedSdrs.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/30 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <DialogTitle className="text-base font-bold">
              Configurar Metas de Performance
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden min-h-0">
          {/* Left: Form fields */}
          <div className="flex-1 p-6 space-y-5 overflow-y-auto">
            {/* Métricas Operacionais */}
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

            {/* Taxas de Conversão */}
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
              {MOCK_SDRS.map((sdr, i) => {
                const isSelected = selectedSdrs.includes(sdr.id);
                return (
                  <button
                    key={sdr.id}
                    onClick={() => toggleSdr(sdr.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left ${
                      isSelected ? "bg-muted/40" : "hover:bg-muted/20"
                    }`}
                  >
                    <div className={`h-8 w-8 rounded-full ${AVATAR_COLORS[i]} flex items-center justify-center text-[10px] font-bold text-white shrink-0`}>
                      {sdr.avatar}
                    </div>
                    <span className="text-xs font-medium truncate flex-1">{sdr.name}</span>
                    <Checkbox
                      checked={isSelected}
                      className="pointer-events-none"
                    />
                  </button>
                );
              })}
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

const SdrDaily = () => {
  const [metasOpen, setMetasOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-foreground tracking-tight">Daily</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitoramento em tempo real de conversão e eficiência.
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => setMetasOpen(true)}>
          <Target className="h-3.5 w-3.5" />
          Metas
        </Button>
      </div>

      <MetasModal open={metasOpen} onOpenChange={setMetasOpen} />

      {/* Resultado Geral */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <SectionHeader icon={BarChart3} title="Resultado Geral" />
          <FullTable data={RESULTADO_GERAL} />
        </CardContent>
      </Card>

      {/* Volume de Leads */}
      <Card className="border-border/30">
        <CardContent className="p-4">
          <SectionHeader icon={BarChart3} title="Volume de Leads" />
          <FullTable data={VOLUME_LEADS} />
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
                {RA_NOSHOW.map((row) => (
                  <TableRow key={row.sdr} className="border-border/20 hover:bg-muted/10">
                    <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.ra}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.noShow}</TableCell>
                    <TableCell className="text-xs px-3 py-2 text-primary font-bold">{row.pct}%</TableCell>
                  </TableRow>
                ))}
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
                {CONTATO_EFF.map((row) => (
                  <TableRow key={row.sdr} className="border-border/20 hover:bg-muted/10">
                    <TableCell className="text-xs font-medium px-3 py-2">{row.sdr}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.newLeads}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.tentativas}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.semResposta}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.lixeira}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.repescagem}</TableCell>
                    <TableCell className="text-xs px-3 py-2">{row.vaiAgendar}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SdrDaily;
