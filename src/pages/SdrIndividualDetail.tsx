import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, TrendingUp, TrendingDown, Phone, Clock, Users, AlertTriangle, Star, CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PeriodFilter from "@/components/comercial/PeriodFilter";
import EfetividadeContatoChart from "@/components/atendimento/EfetividadeContatoChart";
import { cn } from "@/lib/utils";
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

// ── Mock SDR Data ──
const MOCK_SDRS: Record<string, {
  name: string; role: string; team: string; since: string; status: string;
  quarterly: { rr: [number, number]; ra: [number, number]; assist: [number, number]; noshow: [number, number] };
}> = {
  "1": { name: "Lucas Almeida", role: "SDR - Assistente 1", team: "Alpha", since: "Mar 2024", status: "ACTIVE",
    quarterly: { rr: [55, 50], ra: [60, 60], assist: [18, 15], noshow: [12, 15] } },
  "2": { name: "Bia Lindus", role: "SDR - Assistente 2", team: "Alpha", since: "Jun 2024", status: "ACTIVE",
    quarterly: { rr: [30, 50], ra: [40, 60], assist: [8, 15], noshow: [18, 15] } },
  "3": { name: "Roberto Biancos", role: "SDR - Assistente 1", team: "Beta", since: "Jan 2025", status: "ACTIVE",
    quarterly: { rr: [50, 50], ra: [35, 60], assist: [15, 15], noshow: [10, 15] } },
  "4": { name: "Julia M.", role: "SDR - Estagiário", team: "Beta", since: "Set 2025", status: "ACTIVE",
    quarterly: { rr: [15, 50], ra: [20, 60], assist: [5, 15], noshow: [20, 15] } },
};

const MONTHLY_KPIS = [
  { label: "RR", value: "142", change: "+12%", type: "positive" as const, icon: Users },
  { label: "RA", value: "194", change: "+5%", type: "positive" as const, icon: Users },
  { label: "No-Show", value: "14%", change: "-2%", type: "positive" as const, icon: AlertTriangle },
  { label: "Assistência", value: "38", change: "+8%", type: "positive" as const, icon: Star },
  { label: "TEMPO - FECHAMENTO", value: "6.2h", change: "-10%", type: "positive" as const, icon: Clock },
  { label: "TEMPO - AGENDAMENTO", value: "4.2h", change: "-15%", type: "positive" as const, icon: Clock },
  { label: "TEMPO - 1° CONTATO", value: "1.8h", change: "-22%", type: "positive" as const, icon: Clock },
];

const PERIOD_KPIS = [
  { label: "RR", value: "87", change: "+9%", type: "positive" as const },
  { label: "RA", value: "112", change: "+3%", type: "positive" as const },
  { label: "No-Show", value: "11%", change: "-5%", type: "positive" as const },
  { label: "Assistência", value: "22", change: "+12%", type: "positive" as const },
  { label: "TEMPO - FECHAMENTO", value: "5.8h", change: "-8%", type: "positive" as const },
  { label: "TEMPO - AGENDAMENTO", value: "3.8h", change: "-18%", type: "positive" as const },
  { label: "TEMPO - 1° CONTATO", value: "1.5h", change: "-25%", type: "positive" as const },
];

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

// ── Sub-components ──

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}

function formatTenure(sinceStr: string): string {
  const monthMap: Record<string, number> = {
    "Jan": 0, "Fev": 1, "Mar": 2, "Abr": 3, "Mai": 4, "Jun": 5,
    "Jul": 6, "Ago": 7, "Set": 8, "Out": 9, "Nov": 10, "Dez": 11,
  };
  const [monthStr, yearStr] = sinceStr.split(" ");
  const startMonth = monthMap[monthStr] ?? 0;
  const startYear = parseInt(yearStr);
  const now = new Date();
  let months = (now.getFullYear() - startYear) * 12 + (now.getMonth() - startMonth);
  if (months < 0) months = 0;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${rem} ${rem === 1 ? "mês" : "meses"}`;
  if (rem === 0) return `${years} ${years === 1 ? "ano" : "anos"}`;
  return `${years} ${years === 1 ? "ano" : "anos"} e ${rem} ${rem === 1 ? "mês" : "meses"}`;
}

const QuarterlyBar = ({ label, current, target, unit = "", isInverse = false }: {
  label: string; current: number; target: number; unit?: string; isInverse?: boolean;
}) => {
  const pct = Math.min((current / target) * 100, 100);
  const ratio = current / target;

  let barColor: string;
  let valueColor: string;
  if (isInverse) {
    barColor = ratio > 1 ? "bg-destructive" : ratio === 1 ? "bg-emerald-500" : "bg-emerald-500";
    valueColor = ratio > 1 ? "text-destructive" : ratio === 1 ? "text-emerald-400" : "text-foreground";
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

const KpiMiniCard = ({ label, value, change, type, icon: Icon }: {
  label: string; value: string; change: string; type: "positive" | "negative"; icon?: React.ElementType;
}) => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-4 space-y-1.5">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      <p className="text-xl font-black text-foreground">{value}</p>
      <Badge
        variant={type === "positive" ? "default" : "destructive"}
        className="text-[10px] px-1.5 py-0 gap-0.5"
      >
        {type === "positive" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {change}
      </Badge>
    </CardContent>
  </Card>
);

const ConversaoLeadsCard = () => {
  const convertidos = 68;
  const total = 100;
  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest text-center mb-4">
          Conversão de Leads
        </h4>
        <div className="space-y-3">
          <div className="flex justify-between text-xs">
            <span className="text-emerald-400 font-semibold">Convertidos {convertidos}%</span>
            <span className="text-muted-foreground">Não Convertidos {total - convertidos}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-muted/30 overflow-hidden flex">
            <div className="h-full bg-emerald-500 rounded-l-full" style={{ width: `${convertidos}%` }} />
            <div className="h-full bg-muted/50 rounded-r-full" style={{ width: `${total - convertidos}%` }} />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>156 leads convertidos</span>
            <span>73 não convertidos</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const NoShowRateCard = () => {
  const rate = 12;
  const limit = 15;
  const belowLimit = rate <= limit;
  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest text-center mb-4">
          Taxa de No-Show
        </h4>
        <div className="text-center space-y-2">
          <p className="text-4xl font-black text-foreground">{rate}%</p>
          <Badge variant={belowLimit ? "default" : "destructive"} className="text-[10px]">
            {belowLimit ? "ABAIXO DO LIMITE" : "ACIMA DO LIMITE"} ({limit}%)
          </Badge>
          <div className="pt-2 border-t border-border/30 mt-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Oportunidade Perdida</p>
            <p className="text-lg font-bold text-destructive">R$ 24.500</p>
          </div>
        </div>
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
  const sdr = MOCK_SDRS[id || "1"];

  if (!sdr) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">SDR não encontrado.</p>
      </div>
    );
  }

  const { quarterly } = sdr;

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={() => navigate("/comercial/prevendas/individual")} className="gap-1.5 text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Button>

      {/* ─── Profile Header ─── */}
      <Card className="bg-card border-border/30">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Left: avatar + info */}
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-center gap-1.5">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-primary/20 text-primary text-lg font-bold">
                    {getInitials(sdr.name)}
                  </AvatarFallback>
                </Avatar>
                <Badge variant="outline" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                  {sdr.status}
                </Badge>
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">{sdr.name}</h2>
                <p className="text-sm text-muted-foreground">{sdr.role}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <CalendarDays className="h-3 w-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">{formatTenure(sdr.since)}</span>
                </div>
              </div>
            </div>

            {/* Right: quarterly goals */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 md:pl-6 md:border-l border-border/30">
              <QuarterlyBar label="RR" current={quarterly.rr[0]} target={quarterly.rr[1]} />
              <QuarterlyBar label="RA" current={quarterly.ra[0]} target={quarterly.ra[1]} />
              <QuarterlyBar label="Assistência Qual." current={quarterly.assist[0]} target={quarterly.assist[1]} />
              <QuarterlyBar label="No-Show Rate" current={quarterly.noshow[0]} target={quarterly.noshow[1]} unit="%" isInverse />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Indicadores do Mês Atual ─── */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Indicadores do Mês Atual</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {MONTHLY_KPIS.map(k => <KpiMiniCard key={k.label} {...k} />)}
        </div>
      </div>

      {/* ─── Filtros de Período ─── */}
      <div className="flex flex-wrap items-center gap-3">
        <PeriodFilter />
        <Select defaultValue="all">
          <SelectTrigger className="h-9 w-[140px] text-xs"><SelectValue placeholder="Equipe" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas Equipes</SelectItem>
            <SelectItem value="alpha">Alpha</SelectItem>
            <SelectItem value="beta">Beta</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="all">
          <SelectTrigger className="h-9 w-[140px] text-xs"><SelectValue placeholder="Canal" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos Canais</SelectItem>
            <SelectItem value="phone">Telefone</SelectItem>
            <SelectItem value="whatsapp">WhatsApp</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ─── KPIs do Período ─── */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Indicadores do Período</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {PERIOD_KPIS.map(k => <KpiMiniCard key={k.label + "-period"} {...k} />)}
        </div>
      </div>

      {/* ─── Efetividade + Conversão + No-Show ─── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <EfetividadeContatoChart leadsTotal={229} bantTotal={174} />
        <ConversaoLeadsCard />
        <NoShowRateCard />
      </div>

      {/* ─── Charts ─── */}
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
