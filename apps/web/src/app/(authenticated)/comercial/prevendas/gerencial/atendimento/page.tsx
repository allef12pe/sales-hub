"use client";

import { useState, useMemo } from "react";
import { format, subDays } from "date-fns";
import type { DateRange as DayRange } from "react-day-picker";
import { Clock, Download, Users } from "lucide-react";
import {
  ResponsiveContainer, Cell,
  PieChart, Pie,
} from "recharts";
import {
  useAtendimentoDashboard,
  useAtendimentoSdrs,
  KpiCardSkeleton,
  KpiComparisonTable,
  type ComparisonMetricRow,
} from "@/features/comercial";
import { useReunioes } from "@/features/reunioes/hooks/use-reunioes";
import { DateRangePickerWithShortcuts } from "@/features/funil";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/shared/ui/select";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toYMD(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

function defaultRange(daysBack = 29): DayRange {
  const to = new Date();
  const from = subDays(to, daysBack);
  return { from, to };
}

function previousRange(r: DayRange): DayRange {
  if (!r.from || !r.to) return defaultRange();
  const diffMs = r.to.getTime() - r.from.getTime();
  const prevTo = new Date(r.from.getTime() - 86_400_000);
  const prevFrom = new Date(prevTo.getTime() - diffMs);
  return { from: prevFrom, to: prevTo };
}

function rangeToParams(r: DayRange | undefined) {
  return {
    startDate: r?.from ? toYMD(r.from) : undefined,
    endDate: r?.to ? toYMD(r.to) : undefined,
  };
}

function pct(num: number, den: number) {
  if (den === 0) return 0;
  return Math.round((num / den) * 1000) / 10;
}

function fmt(n: number) {
  return n.toLocaleString("pt-BR");
}

function csvEscape(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  return /[,;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map(csvEscape).join(";")).join("\n");
  // BOM UTF-8 — Excel pt-BR abre CSV com acentos corretamente
  const BOM = String.fromCharCode(0xfeff);
  const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-1 h-5 rounded-sm bg-primary" />
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    </div>
  );
}

// ─── Tempo card ───────────────────────────────────────────────────────────────

function TempoCard({ label, days, isLoading }: { label: string; days: number; isLoading: boolean }) {
  if (isLoading) return <KpiCardSkeleton />;
  return (
    <Card className="bg-card">
      <CardContent className="pt-4">
        <div className="flex items-start gap-3">
          <Clock className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-xs text-muted-foreground leading-tight">{label}</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{days > 0 ? days.toFixed(1) : "—"}</p>
            <p className="text-xs text-muted-foreground">dias em média</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Gauge card (taxa %) ──────────────────────────────────────────────────────

function TaxaCard({
  label, sub, value, color, isLoading,
}: {
  label: string; sub?: string; value: number;
  color?: "green" | "amber" | "red"; isLoading: boolean;
}) {
  if (isLoading) return <KpiCardSkeleton />;
  return (
    <Card className="bg-card">
      <CardContent className="pt-4 space-y-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-2xl font-bold tabular-nums ${
          color === "green" ? "text-green-500"
          : color === "red" ? "text-destructive"
          : color === "amber" ? "text-yellow-500"
          : ""
        }`}>
          {value.toFixed(1)}%
        </p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${
              color === "green" ? "bg-green-500"
              : color === "red" ? "bg-destructive"
              : color === "amber" ? "bg-yellow-500"
              : "bg-primary"
            }`}
            style={{ width: `${Math.min(100, value)}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Taxas de Conversão chart ─────────────────────────────────────────────────

function TaxasConversaoChart({
  leadsTotal, raTotal, noshowTotal, rrTotal, isLoading,
}: {
  leadsTotal: number; raTotal: number; noshowTotal: number; rrTotal: number; isLoading: boolean;
}) {
  const stages = [
    { label: "RA / Lead", value: pct(raTotal, leadsTotal), color: "#3b82f6" },
    { label: "No-Show / RA", value: pct(noshowTotal, raTotal), color: "#f59e0b", lower: true },
    { label: "RR / RA", value: pct(rrTotal, raTotal), color: "#22c55e" },
  ];

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Taxas de Conversão vs Lead</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-40 bg-muted/20 rounded animate-pulse" />
        ) : (
          <div className="space-y-4">
            {stages.map((s) => (
              <div key={s.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="font-semibold tabular-nums">{s.value.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, s.value)}%`, background: s.color }}
                  />
                </div>
              </div>
            ))}
            <div className="pt-2 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-lg font-bold">{fmt(leadsTotal)}</p>
                <p className="text-[10px] text-muted-foreground">Leads</p>
              </div>
              <div>
                <p className="text-lg font-bold">{fmt(raTotal)}</p>
                <p className="text-[10px] text-muted-foreground">RA</p>
              </div>
              <div>
                <p className="text-lg font-bold">{fmt(rrTotal)}</p>
                <p className="text-[10px] text-muted-foreground">RR</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Efetividade de Contato chart ─────────────────────────────────────────────

function EfetividadeContatoChart({
  leadsTotal, bantTotal, isLoading,
}: {
  leadsTotal: number; bantTotal: number; isLoading: boolean;
}) {
  const semContato = Math.max(0, leadsTotal - bantTotal);
  const pieData = [
    { name: "Com Contato (BANT)", value: bantTotal, color: "#22c55e" },
    { name: "Sem Contato", value: semContato, color: "#6b7280" },
  ];
  const taxaContato = pct(bantTotal, leadsTotal);

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Efetividade de Contato</CardTitle>
          {!isLoading && (
            <span className="text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full font-medium">
              {taxaContato.toFixed(1)}%
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-40 bg-muted/20 rounded animate-pulse" />
        ) : leadsTotal === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Sem dados.</p>
        ) : (
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={130} height={130}>
              <PieChart>
                <Pie
                  data={pieData.filter((d) => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={60}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  strokeWidth={2}
                >
                  {pieData.filter((d) => d.value > 0).map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 flex-1">
              {pieData.map((d) => (
                <div key={d.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                  <span className="text-xs flex-1 truncate">{d.name}</span>
                  <span className="text-xs font-semibold tabular-nums">{fmt(d.value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Taxa BANTs chart ─────────────────────────────────────────────────────────

function TaxaBantsChart({
  bantComRa, bantSemRa, isLoading,
}: {
  bantComRa: number; bantSemRa: number; isLoading: boolean;
}) {
  const total = bantComRa + bantSemRa;
  const data = [
    { label: "BANT → RA (qualificado)", value: bantComRa, color: "#22c55e" },
    { label: "BANT sem RA (desqualificado)", value: bantSemRa, color: "#f59e0b" },
  ];

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Taxa de BANTs por Qualificação</CardTitle>
          {!isLoading && total > 0 && (
            <span className="text-xs text-muted-foreground">{fmt(total)} total</span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-32 bg-muted/20 rounded animate-pulse" />
        ) : total === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Sem dados de BANT.</p>
        ) : (
          <div className="space-y-4">
            {data.map((d) => (
              <div key={d.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{d.label}</span>
                  <span className="font-semibold tabular-nums">
                    {fmt(d.value)} · {pct(d.value, total).toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 bg-muted/30 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct(d.value, total)}%`, background: d.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Filters ──────────────────────────────────────────────────────────────────

function AtendimentoFilters({
  range, onRangeChange, sdrId, onSdrChange,
}: {
  range: DayRange | undefined;
  onRangeChange: (r: DayRange | undefined) => void;
  sdrId: string;
  onSdrChange: (v: string) => void;
}) {
  const { data: sdrs = [], isLoading } = useAtendimentoSdrs();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DateRangePickerWithShortcuts value={range} onChange={onRangeChange} />
      <Select value={sdrId} onValueChange={onSdrChange} disabled={isLoading}>
        <SelectTrigger className="h-9 text-sm w-[200px]">
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            <SelectValue placeholder="Todos os SDRs" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os SDRs</SelectItem>
          {sdrs.map((s) => (
            <SelectItem key={s.sdrId} value={String(s.sdrId)}>
              {s.nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {sdrId !== "all" && (
        <Button variant="ghost" size="sm" className="h-9 text-muted-foreground" onClick={() => onSdrChange("all")}>
          Limpar
        </Button>
      )}
    </div>
  );
}

// ─── Tab: Métricas ────────────────────────────────────────────────────────────

function MetricsView({
  range, sdrId, onRangeChange, onSdrChange,
}: {
  range: DayRange | undefined;
  sdrId: string;
  onRangeChange: (r: DayRange | undefined) => void;
  onSdrChange: (v: string) => void;
}) {
  const { startDate, endDate } = rangeToParams(range);
  const sdrParam = sdrId !== "all" ? parseInt(sdrId, 10) : undefined;

  const { data, isLoading, isError } = useAtendimentoDashboard({
    startDate, endDate, sdrId: sdrParam,
  });

  if (isError) {
    return <p className="text-sm text-destructive py-8">Erro ao carregar métricas de atendimento.</p>;
  }

  const d = data;
  const leadsTotal = d?.leadsTotal ?? 0;
  const bantTotal = d?.bantTotal ?? 0;
  const raTotal = d?.raTotal ?? 0;
  const rrTotal = d?.rrTotal ?? 0;
  const noshowTotal = d?.noshowTotal ?? 0;

  const taxaRaNewLead = pct(raTotal, leadsTotal);
  const taxaRaBant = pct(d?.bantComRa ?? 0, bantTotal);
  const taxaContato = pct(bantTotal, leadsTotal);
  const taxaNoShow = pct(noshowTotal, raTotal);
  const taxaRr = pct(rrTotal, raTotal);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <AtendimentoFilters
        range={range}
        onRangeChange={onRangeChange}
        sdrId={sdrId}
        onSdrChange={onSdrChange}
      />

      {/* ── Indicadores Gerais ── */}
      <div className="space-y-3">
        <SectionHeader title="Indicadores Gerais" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <KpiCardSkeleton key={i} />)
          ) : (
            <>
              {/* Reuniões Agendadas */}
              <Card className="bg-card">
                <CardContent className="pt-4">
                  <p className="text-xs text-muted-foreground">Reuniões Agendadas (RA)</p>
                  <p className="text-3xl font-bold mt-1 tabular-nums">{fmt(raTotal)}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {fmt(rrTotal)} realizadas · {fmt(noshowTotal)} no-show
                  </p>
                </CardContent>
              </Card>

              {/* Taxa de RA: New Lead + BANT */}
              <Card className="bg-card">
                <CardContent className="pt-4 space-y-3">
                  <p className="text-xs text-muted-foreground">Taxa de RA</p>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">New Lead → RA</span>
                        <span className="font-semibold">{taxaRaNewLead.toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(100, taxaRaNewLead)}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">BANT → RA</span>
                        <span className="font-semibold">{taxaRaBant.toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, taxaRaBant)}%` }} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Taxa de Contato */}
              <Card className="bg-card">
                <CardContent className="pt-4 space-y-2">
                  <p className="text-xs text-muted-foreground">Taxa de Contato</p>
                  <p className={`text-2xl font-bold tabular-nums ${taxaContato >= 50 ? "text-green-500" : "text-yellow-500"}`}>
                    {taxaContato.toFixed(1)}%
                  </p>
                  <p className="text-xs text-muted-foreground">{fmt(bantTotal)} BANTs de {fmt(leadsTotal)} leads</p>
                  <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${taxaContato >= 50 ? "bg-green-500" : "bg-yellow-500"}`} style={{ width: `${Math.min(100, taxaContato)}%` }} />
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* ── Tempo Médio ── */}
      <div className="space-y-3">
        <SectionHeader title="Tempo Médio" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <TempoCard label="Lead → Agendamento" days={d?.avgLeadToRaDays ?? 0} isLoading={isLoading} />
          <TempoCard label="Lead → Fechamento (Won)" days={d?.avgLeadToWonDays ?? 0} isLoading={isLoading} />
          <TempoCard label="Lead → Primeiro Contato" days={d?.avgLeadToBantDays ?? 0} isLoading={isLoading} />
        </div>
      </div>

      {/* ── Taxas de Conversão + Efetividade ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TaxasConversaoChart
            leadsTotal={leadsTotal}
            raTotal={raTotal}
            noshowTotal={noshowTotal}
            rrTotal={rrTotal}
            isLoading={isLoading}
          />
        </div>
        <EfetividadeContatoChart leadsTotal={leadsTotal} bantTotal={bantTotal} isLoading={isLoading} />
      </div>

      {/* ── No-Show + RR ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TaxaCard
          label="Taxa de No-Show vs Agendamento"
          sub={`${fmt(noshowTotal)} no-shows de ${fmt(raTotal)} agendadas`}
          value={taxaNoShow}
          color={taxaNoShow < 20 ? "green" : taxaNoShow < 35 ? "amber" : "red"}
          isLoading={isLoading}
        />
        <TaxaCard
          label="Taxa de RR vs Agendadas"
          sub={`${fmt(rrTotal)} realizadas de ${fmt(raTotal)} agendadas`}
          value={taxaRr}
          color={taxaRr >= 60 ? "green" : taxaRr >= 40 ? "amber" : "red"}
          isLoading={isLoading}
        />
      </div>

      {/* ── BANTs ── */}
      <TaxaBantsChart
        bantComRa={d?.bantComRa ?? 0}
        bantSemRa={d?.bantSemRa ?? 0}
        isLoading={isLoading}
      />
    </div>
  );
}

// ─── Tab: Análise ─────────────────────────────────────────────────────────────

function AnaliseView({ range }: { range: DayRange | undefined }) {
  const { startDate, endDate } = rangeToParams(range);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useReunioes({
    startDate: startDate ? startDate + "T00:00:00.000Z" : undefined,
    endDate: endDate ? endDate + "T00:00:00.000Z" : undefined,
    page,
    pageSize: 50,
  });

  const exportRows = useMemo(() => {
    const header = ["Reunião", "Lead", "Empresa", "SDR", "Closer", "Status", "Agendada", "Realizada"];
    const body = (data?.data ?? []).map((r) => [
      r.id,
      r.leadNome ?? "",
      r.leadEmpresa ?? "",
      r.sdrNome ?? "",
      r.closerNome ?? "",
      r.statusId ?? "",
      r.dataAgendada,
      r.dataRealizada ?? "",
    ]);
    return [header, ...body];
  }, [data]);

  if (isError) return <p className="text-sm text-destructive py-8">Erro ao carregar reuniões.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {data ? `${fmt(data.total)} reuniões no período` : "Carregando…"}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadCsv(`reunioes-${startDate ?? "all"}_${endDate ?? "all"}.csv`, exportRows)}
          disabled={!data || data.data.length === 0}
        >
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <Card className="bg-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Lead", "SDR", "Closer", "Status", "Agendada", "Realizada"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="h-4 bg-muted/30 rounded animate-pulse" />
                        </td>
                      </tr>
                    ))
                  : data?.data.map((r) => (
                      <tr key={r.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-2.5 truncate max-w-[180px]">{r.leadNome ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{r.sdrNome ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{r.closerNome ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{r.statusId ?? "—"}</td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {new Date(r.dataAgendada).toLocaleString("pt-BR")}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {r.dataRealizada ? new Date(r.dataRealizada).toLocaleString("pt-BR") : "—"}
                        </td>
                      </tr>
                    ))}
                {!isLoading && data?.data.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground text-sm">
                      Nenhuma reunião no período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Anterior</Button>
          <span className="text-xs text-muted-foreground">Página {data.page} de {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Próxima</Button>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Comparação ──────────────────────────────────────────────────────────

function ComparacaoView({ rangeA, rangeB }: { rangeA: DayRange; rangeB: DayRange }) {
  const paramsA = rangeToParams(rangeA);
  const paramsB = rangeToParams(rangeB);

  const a = useAtendimentoDashboard({ startDate: paramsA.startDate, endDate: paramsA.endDate });
  const b = useAtendimentoDashboard({ startDate: paramsB.startDate, endDate: paramsB.endDate });

  const isLoading = a.isLoading || b.isLoading;

  const rows: ComparisonMetricRow[] = useMemo(() => {
    if (!a.data || !b.data) return [];
    const ad = a.data, bd = b.data;
    return [
      { label: "Leads", valueA: ad.leadsTotal, valueB: bd.leadsTotal },
      { label: "Reuniões Agendadas (RA)", valueA: ad.raTotal, valueB: bd.raTotal },
      { label: "Reuniões Realizadas (RR)", valueA: ad.rrTotal, valueB: bd.rrTotal },
      { label: "No-Show", valueA: ad.noshowTotal, valueB: bd.noshowTotal, higherIsBetter: false },
      { label: "Won", valueA: ad.wonTotal, valueB: bd.wonTotal },
      { label: "BANTs (Contato)", valueA: ad.bantTotal, valueB: bd.bantTotal },
      { label: "BANT → RA", valueA: ad.bantComRa, valueB: bd.bantComRa },
      { label: "Taxa de Contato", valueA: pct(ad.bantTotal, ad.leadsTotal), valueB: pct(bd.bantTotal, bd.leadsTotal), suffix: "%", decimals: 1 },
      { label: "Taxa RA/Lead", valueA: pct(ad.raTotal, ad.leadsTotal), valueB: pct(bd.raTotal, bd.leadsTotal), suffix: "%", decimals: 1 },
      { label: "Taxa RR/RA", valueA: pct(ad.rrTotal, ad.raTotal), valueB: pct(bd.rrTotal, bd.raTotal), suffix: "%", decimals: 1 },
      { label: "Taxa No-Show", valueA: pct(ad.noshowTotal, ad.raTotal), valueB: pct(bd.noshowTotal, bd.raTotal), suffix: "%", decimals: 1, higherIsBetter: false },
      { label: "Lead → RA (dias)", valueA: ad.avgLeadToRaDays, valueB: bd.avgLeadToRaDays, suffix: " d", decimals: 1, higherIsBetter: false },
      { label: "Lead → Won (dias)", valueA: ad.avgLeadToWonDays, valueB: bd.avgLeadToWonDays, suffix: " d", decimals: 1, higherIsBetter: false },
      { label: "Lead → Contato (dias)", valueA: ad.avgLeadToBantDays, valueB: bd.avgLeadToBantDays, suffix: " d", decimals: 1, higherIsBetter: false },
    ];
  }, [a.data, b.data]);

  if (a.isError || b.isError) return <p className="text-sm text-destructive py-8">Erro ao carregar comparação.</p>;
  if (isLoading) return <div className="h-64 bg-card animate-pulse rounded-xl" />;

  return (
    <KpiComparisonTable
      title="Atendimento — Período A × B"
      rows={rows}
      labelA={`${paramsA.startDate ?? "—"} → ${paramsA.endDate ?? "—"}`}
      labelB={`${paramsB.startDate ?? "—"} → ${paramsB.endDate ?? "—"}`}
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ComercialAtendimentoPage() {
  const [range, setRange] = useState<DayRange | undefined>(() => defaultRange());
  const [sdrId, setSdrId] = useState("all");
  const [rangeA, setRangeA] = useState<DayRange | undefined>(() => previousRange(defaultRange()));
  const [rangeB, setRangeB] = useState<DayRange | undefined>(() => defaultRange());

  return (
    <div className="space-y-4">
      <Tabs defaultValue="metricas" className="w-full">
        <TabsList>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="analise">Análise</TabsTrigger>
          <TabsTrigger value="comparacao">Comparação</TabsTrigger>
        </TabsList>

        <TabsContent value="metricas" className="space-y-4 mt-4">
          <MetricsView
            range={range}
            sdrId={sdrId}
            onRangeChange={setRange}
            onSdrChange={setSdrId}
          />
        </TabsContent>

        <TabsContent value="analise" className="space-y-4 mt-4">
          <DateRangePickerWithShortcuts value={range} onChange={setRange} />
          <AnaliseView range={range} />
        </TabsContent>

        <TabsContent value="comparacao" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Período A</p>
              <DateRangePickerWithShortcuts value={rangeA} onChange={setRangeA} />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Período B</p>
              <DateRangePickerWithShortcuts value={rangeB} onChange={setRangeB} />
            </div>
          </div>
          <ComparacaoView
            rangeA={rangeA ?? defaultRange()}
            rangeB={rangeB ?? defaultRange()}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
