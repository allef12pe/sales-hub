import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, TrendingUp, TrendingDown, Users, AlertTriangle, Star, Clock, CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import PeriodFilter from "@/components/comercial/PeriodFilter";
import EfetividadeContatoChart from "@/components/atendimento/EfetividadeContatoChart";
import { cn } from "@/lib/utils";
import { useSdrIndividual, SdrMetrics } from "@/hooks/useSdrIndividual";
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

// ── Mock data (metas + histórico) ──
const MOCK_GOALS = { rr: 50, ra: 60, assist: 15, noshow: 15 };

const PERF_HISTORY = [
  { month: "Jan", ra: 28, rr: 18 },
  { month: "Fev", ra: 35, rr: 22 },
  { month: "Mar", ra: 42, rr: 30 },
  { month: "Abr", ra: 38, rr: 28 },
  { month: "Mai", ra: 50, rr: 35 },
  { month: "Jun", ra: 58, rr: 42 },
];

const RR_NOSHOW_HISTORY = [
  { month: "Jan", rr: 18, noshow: 8 },
  { month: "Fev", rr: 22, noshow: 6 },
  { month: "Mar", rr: 30, noshow: 10 },
  { month: "Abr", rr: 28, noshow: 12 },
  { month: "Mai", rr: 35, noshow: 7 },
  { month: "Jun", rr: 42, noshow: 9 },
];

const TEMPOS_HISTORY = [
  { month: "Jan", agendamento: 5.2, contato: 2.4, fechamento: 8.1 },
  { month: "Fev", agendamento: 4.8, contato: 2.1, fechamento: 7.5 },
  { month: "Mar", agendamento: 4.5, contato: 1.9, fechamento: 7.0 },
  { month: "Abr", agendamento: 4.9, contato: 2.2, fechamento: 7.8 },
  { month: "Mai", agendamento: 4.0, contato: 1.6, fechamento: 6.5 },
  { month: "Jun", agendamento: 4.2, contato: 1.8, fechamento: 6.2 },
];

// ── Helpers ──
function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}

function formatTenure(admissao: string | null): string {
  if (!admissao) return "—";
  const start = new Date(admissao);
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (months < 0) months = 0;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${rem} ${rem === 1 ? "mês" : "meses"}`;
  if (rem === 0) return `${years} ${years === 1 ? "ano" : "anos"}`;
  return `${years} ${years === 1 ? "ano" : "anos"} e ${rem} ${rem === 1 ? "mês" : "meses"}`;
}

// ── Sub-components ──
const QuarterlyBar = ({ label, current, target, unit = "", isInverse = false }: {
  label: string; current: number; target: number; unit?: string; isInverse?: boolean;
}) => {
  const pct = Math.min((current / target) * 100, 100);
  const ratio = current / target;
  let barColor: string;
  let valueColor: string;
  if (isInverse) {
    barColor = ratio > 1 ? "bg-destructive" : "bg-emerald-500";
    valueColor = ratio > 1 ? "text-destructive" : "text-emerald-400";
  } else {
    barColor = ratio > 1 ? "bg-yellow-500" : ratio === 1 ? "bg-emerald-500" : "bg-muted-foreground/40";
    valueColor = ratio > 1 ? "text-yellow-400" : ratio === 1 ? "text-emerald-400" : "text-foreground";
  }
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <span className="text-xs font-bold">
          <span className={valueColor}>{current}{unit}</span>
          <span className="text-muted-foreground font-normal"> / {target}{unit}</span>
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted/30 overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", barColor)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const KpiMiniCard = ({ label, value, icon: Icon, isLoading }: {
  label: string; value: string; icon?: React.ElementType; isLoading?: boolean;
}) => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-4 space-y-1.5">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      {isLoading ? <Skeleton className="h-7 w-16" /> : <p className="text-xl font-black text-foreground">{value}</p>}
    </CardContent>
  </Card>
);

function metricsToKpis(m: SdrMetrics | null | undefined) {
  if (!m) return [];
  const noshowRate = m.ra_count > 0 ? Math.round((m.noshow_count / m.ra_count) * 100) : 0;
  return [
    { label: "RR", value: String(m.rr_count), icon: Users },
    { label: "RA", value: String(m.ra_count), icon: Users },
    { label: "No-Show", value: `${noshowRate}%`, icon: AlertTriangle },
    { label: "Assistência", value: String(m.won_count), icon: Star },
    { label: "TEMPO - FECHAMENTO", value: `${(m.avg_tempo_fechamento / 24).toFixed(1)}d`, icon: Clock },
    { label: "TEMPO - AGENDAMENTO", value: `${(m.avg_tempo_agendamento / 24).toFixed(1)}d`, icon: Clock },
    { label: "TEMPO - 1° CONTATO", value: `${(m.avg_tempo_contato / 24).toFixed(1)}d`, icon: Clock },
  ];
}

const ConversaoLeadsCard = ({ leadsTotal, bantTotal, isLoading }: { leadsTotal: number; bantTotal: number; isLoading?: boolean }) => {
  const convertidos = leadsTotal > 0 ? Math.round((bantTotal / leadsTotal) * 100) : 0;
  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest text-center mb-4">Conversão de Leads</h4>
        {isLoading ? <Skeleton className="h-16 w-full" /> : (
          <div className="space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-emerald-400 font-semibold">Convertidos {convertidos}%</span>
              <span className="text-muted-foreground">Não Convertidos {100 - convertidos}%</span>
            </div>
            <div className="h-3 w-full rounded-full bg-muted/30 overflow-hidden flex">
              <div className="h-full bg-emerald-500 rounded-l-full" style={{ width: `${convertidos}%` }} />
              <div className="h-full bg-muted/50 rounded-r-full" style={{ width: `${100 - convertidos}%` }} />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>{bantTotal} leads convertidos</span>
              <span>{leadsTotal - bantTotal} não convertidos</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const NoShowRateCard = ({ noshowCount, raCount, isLoading }: { noshowCount: number; raCount: number; isLoading?: boolean }) => {
  const rate = raCount > 0 ? Math.round((noshowCount / raCount) * 100) : 0;
  const limit = 15;
  const belowLimit = rate <= limit;
  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest text-center mb-4">Taxa de No-Show</h4>
        {isLoading ? <Skeleton className="h-16 w-full" /> : (
          <div className="text-center space-y-2">
            <p className="text-4xl font-black text-foreground">{rate}%</p>
            <Badge variant={belowLimit ? "default" : "destructive"} className="text-[10px]">
              {belowLimit ? "ABAIXO DO LIMITE" : "ACIMA DO LIMITE"} ({limit}%)
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ChartCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-4">{title}</h4>
      <div className="h-[220px]">{children}</div>
    </CardContent>
  </Card>
);

// ── Main Page ──
const SdrIndividualDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { monthData, monthLoading, periodData, periodLoading, dateRange, setDateRange } = useSdrIndividual(id || "0");

  const sdrInfo = monthData || periodData;

  if (!monthLoading && !sdrInfo) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">SDR não encontrado.</p>
        <Button variant="ghost" size="sm" onClick={() => navigate("/comercial/prevendas/individual")} className="gap-1.5 text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>
      </div>
    );
  }

  const monthKpis = metricsToKpis(monthData);
  const periodKpis = metricsToKpis(periodData);

  const noshowRate = monthData && monthData.ra_count > 0
    ? Math.round((monthData.noshow_count / monthData.ra_count) * 100) : 0;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/comercial/prevendas/individual")} className="gap-1.5 text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Button>

      {/* ─── Profile Header ─── */}
      <Card className="bg-card border-border/30">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-center gap-1.5">
                <Avatar className="h-16 w-16">
                  {sdrInfo?.photo_url && <AvatarImage src={sdrInfo.photo_url} />}
                  <AvatarFallback className="bg-primary/20 text-primary text-lg font-bold">
                    {sdrInfo ? getInitials(sdrInfo.nome) : "??"}
                  </AvatarFallback>
                </Avatar>
                <Badge variant="outline" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                  ACTIVE
                </Badge>
              </div>
              <div>
                {monthLoading ? <Skeleton className="h-6 w-40 mb-1" /> : (
                  <h2 className="text-lg font-bold text-foreground">{sdrInfo?.nome}</h2>
                )}
                <p className="text-sm text-muted-foreground">{sdrInfo?.cargo || "SDR"}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <CalendarDays className="h-3 w-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">{formatTenure(sdrInfo?.data_admissao ?? null)}</span>
                </div>
              </div>
            </div>

            {/* Quarterly goals (mock metas, real current values) */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 md:pl-6 md:border-l border-border/30">
              <QuarterlyBar label="RR" current={monthData?.rr_count ?? 0} target={MOCK_GOALS.rr} />
              <QuarterlyBar label="RA" current={monthData?.ra_count ?? 0} target={MOCK_GOALS.ra} />
              <QuarterlyBar label="Assistência Qual." current={monthData?.won_count ?? 0} target={MOCK_GOALS.assist} />
              <QuarterlyBar label="No-Show Rate" current={noshowRate} target={MOCK_GOALS.noshow} unit="%" isInverse />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Indicadores do Mês Atual ─── */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Indicadores do Mês Atual</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {monthLoading
            ? Array.from({ length: 7 }).map((_, i) => <KpiMiniCard key={i} label="..." value="" isLoading />)
            : monthKpis.map(k => <KpiMiniCard key={k.label} {...k} />)
          }
        </div>
      </div>

      {/* ─── Filtros de Período ─── */}
      <div className="flex flex-wrap items-center gap-3">
        <PeriodFilter value={dateRange} onChange={setDateRange} />
      </div>

      {/* ─── KPIs do Período ─── */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Indicadores do Período</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {periodLoading
            ? Array.from({ length: 7 }).map((_, i) => <KpiMiniCard key={i} label="..." value="" isLoading />)
            : periodKpis.map(k => <KpiMiniCard key={k.label + "-period"} {...k} />)
          }
        </div>
      </div>

      {/* ─── Efetividade + Conversão + No-Show ─── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <EfetividadeContatoChart
          leadsTotal={periodData?.leads_total ?? 0}
          bantTotal={periodData?.bant_total ?? 0}
        />
        <ConversaoLeadsCard
          leadsTotal={periodData?.leads_total ?? 0}
          bantTotal={periodData?.bant_total ?? 0}
          isLoading={periodLoading}
        />
        <NoShowRateCard
          noshowCount={periodData?.noshow_count ?? 0}
          raCount={periodData?.ra_count ?? 0}
          isLoading={periodLoading}
        />
      </div>

      {/* ─── Charts (mock histórico) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Performance Histórica">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={PERF_HISTORY}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
              <Area type="natural" dataKey="ra" stroke="#facc15" fill="#facc15" fillOpacity={0.15} strokeWidth={2} name="RA" />
              <Area type="natural" dataKey="rr" stroke="#22c55e" fill="#22c55e" fillOpacity={0.15} strokeWidth={2} name="RR" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Histórico RR vs No-Show">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={RR_NOSHOW_HISTORY}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
              <Line type="natural" dataKey="rr" stroke="#22c55e" strokeWidth={2} dot={false} name="RR" />
              <Line type="natural" dataKey="noshow" stroke="#f43f5e" strokeWidth={2} dot={false} name="No-Show" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Análise de Tempos Médios (horas)">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={TEMPOS_HISTORY}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Line type="natural" dataKey="agendamento" stroke="#facc15" strokeWidth={2} dot={false} name="Agendamento" />
            <Line type="natural" dataKey="contato" stroke="#22c55e" strokeWidth={2} dot={false} name="1º Contato" />
            <Line type="natural" dataKey="fechamento" stroke="#3b82f6" strokeWidth={2} dot={false} name="Fechamento" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};

export default SdrIndividualDetail;
