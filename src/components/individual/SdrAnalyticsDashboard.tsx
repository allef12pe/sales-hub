import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";
import type { PersonData, SdrAnalyticsData } from "./PersonCard";

/* ───── Aggregation ───── */

const aggregate = (people: PersonData[]): SdrAnalyticsData => {
  if (people.length === 1 && people[0].analytics) return people[0].analytics;

  const items = people.map((p) => p.analytics!);
  const n = items.length;

  const sum = (fn: (a: SdrAnalyticsData) => number) => items.reduce((s, a) => s + fn(a), 0);
  const avg = (fn: (a: SdrAnalyticsData) => number) => sum(fn) / n;

  const totalConvertidos = sum((a) => a.conversion.convertidos);
  const totalNaoConvertidos = sum((a) => a.conversion.naoConvertidos);
  const totalAll = totalConvertidos + totalNaoConvertidos;

  return {
    conversion: {
      rate: Math.round((totalConvertidos / totalAll) * 1000) / 10,
      trend: items[0].conversion.trend,
      convertidos: totalConvertidos,
      naoConvertidos: totalNaoConvertidos,
    },
    volumes: {
      ra: sum((a) => a.volumes.ra),
      rr: sum((a) => a.volumes.rr),
      assistencia: sum((a) => a.volumes.assistencia),
      noShow: sum((a) => a.volumes.noShow),
    },
    time: {
      avgScheduling: `${avg((a) => parseFloat(a.time.avgScheduling)).toFixed(1)}h`,
      avgSchedulingSub: "Média do grupo",
      avgClosing: `${avg((a) => parseFloat(a.time.avgClosing)).toFixed(1)}d`,
      avgClosingSub: "Média do grupo",
      avgFirstContact: `${Math.round(avg((a) => parseFloat(a.time.avgFirstContact)))}m`,
      avgFirstContactSub: "Média do grupo",
    },
    effectiveness: Math.round(avg((a) => a.effectiveness)),
    costs: {
      assistencia: Math.round(avg((a) => a.costs.assistencia) * 100) / 100,
      ra: Math.round(avg((a) => a.costs.ra) * 100) / 100,
      rr: Math.round(avg((a) => a.costs.rr) * 100) / 100,
      noShow: Math.round(avg((a) => a.costs.noShow) * 100) / 100,
    },
    roi: {
      totalROI: Math.round(avg((a) => a.roi.totalROI) * 10) / 10,
      pipeline: sum((a) => a.roi.pipeline),
      retornoAssistencia: Math.round(avg((a) => a.roi.retornoAssistencia)),
      retornoRA: Math.round(avg((a) => a.roi.retornoRA)),
      retornoRR: Math.round(avg((a) => a.roi.retornoRR)),
      retornoNoShow: 0,
    },
  };
};

/* ───── Helpers ───── */

const fmtCurrency = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtCurrencyShort = (v: number) =>
  v >= 1000
    ? `R$ ${(v / 1000).toFixed(1).replace(".", ",")}k`
    : fmtCurrency(v);

/* ───── Sub-components ───── */

const ConversionCard = ({ data }: { data: SdrAnalyticsData }) => {
  const { rate, trend, convertidos, naoConvertidos } = data.conversion;
  const total = convertidos + naoConvertidos;

  return (
    <Card className="border-t-2 border-t-primary">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Taxa de Conversão</CardTitle>
          <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
            <TrendingUp className="h-3 w-3" /> {trend}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-4xl font-bold text-foreground">{rate}%</p>
        <div className="flex h-8 w-full overflow-hidden rounded">
          <div className="bg-green-500" style={{ width: `${(convertidos / total) * 100}%` }} />
          <div className="bg-muted" style={{ width: `${(naoConvertidos / total) * 100}%` }} />
        </div>
        <div className="flex gap-6 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            <span className="text-muted-foreground">CONVERTIDOS ({convertidos})</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
            <span className="text-muted-foreground">NÃO CONVERTIDOS ({naoConvertidos})</span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

const VolumesCard = ({ data }: { data: SdrAnalyticsData }) => {
  const volumeItems = [
    { label: "RA (Reunião Agendada)", value: data.volumes.ra, color: "hsl(var(--primary))" },
    { label: "RR (Reunião Realizada)", value: data.volumes.rr, color: "hsl(var(--foreground))" },
    { label: "Assistência", value: data.volumes.assistencia, color: "hsl(var(--primary))" },
    { label: "No-Show", value: data.volumes.noShow, color: "hsl(0 80% 60%)" },
  ];
  const maxValue = Math.max(...volumeItems.map((d) => d.value));

  return (
    <Card className="border-t-2 border-t-primary">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Volumes por Categoria</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {volumeItems.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="text-foreground font-semibold">{item.value}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted">
              <div
                className="h-1.5 rounded-full transition-all"
                style={{ width: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%`, backgroundColor: item.color }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

const TimeCard = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
  <Card>
    <CardHeader className="pb-1">
      <CardTitle className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-3xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-primary mt-1">{sub}</p>
    </CardContent>
  </Card>
);

const EffectivenessCard = ({ value }: { value: number }) => {
  const pieData = [{ name: "Reachable", value }, { name: "Unreachable", value: 100 - value }];
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-[10px] uppercase tracking-wider text-primary">CONTACT EFFECTIVENESS</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-center">
        <div className="relative h-28 w-28">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} innerRadius={38} outerRadius={50} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                <Cell fill="hsl(var(--primary))" />
                <Cell fill="hsl(var(--muted))" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-primary">{value}%</span>
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Reachable</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const CostAnalysisCard = ({ data }: { data: SdrAnalyticsData }) => {
  const costItems = [
    { label: "CUSTO POR ASSISTÊNCIA", value: data.costs.assistencia, color: "hsl(210 80% 60%)" },
    { label: "CUSTO POR RA", value: data.costs.ra, color: "hsl(210 80% 60%)" },
    { label: "CUSTO POR RR", value: data.costs.rr, color: "hsl(210 80% 60%)" },
    { label: "CUSTO POR NO-SHOW", value: data.costs.noShow, color: "hsl(0 80% 60%)" },
  ];

  return (
    <Card className="border-t-2 border-t-muted-foreground/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Efficiency Cost Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {costItems.map((item) => (
            <div key={item.label} className="space-y-2 rounded-lg bg-muted/30 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.label}</p>
              <p className="text-xl font-bold text-foreground">{fmtCurrency(item.value)}</p>
              <div className="h-1 w-full rounded-full bg-muted">
                <div className="h-1 rounded-full" style={{ width: `${Math.min((item.value / 200) * 100, 100)}%`, backgroundColor: item.color }} />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const ROICard = ({ data }: { data: SdrAnalyticsData }) => {
  const retornos = [
    { label: "VALOR DE RETORNO POR ASSISTÊNCIA", value: data.roi.retornoAssistencia },
    { label: "VALOR DE RETORNO POR RA", value: data.roi.retornoRA },
    { label: "VALOR DE RETORNO POR RR", value: data.roi.retornoRR },
    { label: "VALOR DE RETORNO POR NO-SHOW", value: data.roi.retornoNoShow },
  ];

  return (
    <Card className="border-t-2 border-t-green-500">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Return on Pipeline (ROI)</CardTitle>
          <TrendingUp className="h-4 w-4 text-primary" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-6">
          <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-lg border-2 border-green-500">
            <div className="text-center">
              <p className="text-[10px] text-muted-foreground">Total ROI</p>
              <p className="text-xl font-bold text-green-500">{data.roi.totalROI}x</p>
            </div>
          </div>
          <div className="flex-1 space-y-2">
            <p className="text-[10px] text-muted-foreground">Potential Revenue vs Acquisition Cost</p>
            <p className="text-2xl font-bold text-foreground">{fmtCurrencyShort(data.roi.pipeline)}</p>
            <div className="flex items-center justify-between text-[10px]">
              <div className="h-1.5 flex-1 rounded-full bg-muted mr-2">
                <div className="h-1.5 rounded-full bg-green-500" style={{ width: "75%" }} />
              </div>
              <span className="text-muted-foreground uppercase">In Pipeline</span>
            </div>
          </div>
        </div>
        <div className="space-y-2 border-t border-border pt-3">
          {retornos.map((r) => (
            <div key={r.label} className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{r.label}</span>
              <span className={r.value > 0 ? "font-semibold text-primary" : "text-muted-foreground"}>{fmtCurrency(r.value)}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

/* ───── Main Dashboard ───── */

interface SdrAnalyticsDashboardProps {
  selectedPeople: PersonData[];
}

const SdrAnalyticsDashboard = ({ selectedPeople }: SdrAnalyticsDashboardProps) => {
  const validPeople = selectedPeople.filter((p) => p.analytics);

  const data = useMemo(() => {
    if (validPeople.length === 0) return null;
    return aggregate(validPeople);
  }, [validPeople]);

  if (!data) return null;

  const names = validPeople.map((p) => p.name).join(", ");

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Exibindo dados de: <span className="font-medium text-foreground">{names}</span>
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ConversionCard data={data} />
        <VolumesCard data={data} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <TimeCard label="AVG. TIME SCHEDULING" value={data.time.avgScheduling} sub={data.time.avgSchedulingSub} />
        <TimeCard label="AVG. TIME CLOSING" value={data.time.avgClosing} sub={data.time.avgClosingSub} />
        <TimeCard label="AVG. FIRST CONTACT" value={data.time.avgFirstContact} sub={data.time.avgFirstContactSub} />
        <EffectivenessCard value={data.effectiveness} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CostAnalysisCard data={data} />
        <ROICard data={data} />
      </div>
    </div>
  );
};

export default SdrAnalyticsDashboard;
