import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

/* ───── Mock Data ───── */
const conversionData = {
  rate: 64.2,
  trend: "+12%",
  convertidos: 128,
  naoConvertidos: 72,
};

const volumeData = [
  { label: "RA (Reunião Agendada)", value: 84, color: "hsl(var(--primary))" },
  { label: "RR (Reunião Realizada)", value: 62, color: "hsl(var(--foreground))" },
  { label: "Assistência", value: 45, color: "hsl(var(--primary))" },
  { label: "No-Show", value: 12, color: "hsl(0 80% 60%)" },
];

const timeMetrics = [
  { label: "AVG. TIME SCHEDULING", value: "1.4h", sub: "-15m vs avg" },
  { label: "AVG. TIME CLOSING", value: "4.2d", sub: "Stable" },
  { label: "AVG. FIRST CONTACT", value: "8m", sub: "Elite Speed" },
];

const costData = [
  { label: "CUSTO POR ASSISTÊNCIA", value: 42.5, color: "hsl(210 80% 60%)" },
  { label: "CUSTO POR RA", value: 118.2, color: "hsl(210 80% 60%)" },
  { label: "CUSTO POR RR", value: 156.0, color: "hsl(210 80% 60%)" },
  { label: "CUSTO POR NO-SHOW", value: 12.1, color: "hsl(0 80% 60%)" },
];

const roiData = {
  totalROI: 12.4,
  pipeline: 48200,
  retornos: [
    { label: "VALOR DE RETORNO POR ASSISTÊNCIA", value: 840 },
    { label: "VALOR DE RETORNO POR RA", value: 2450 },
    { label: "VALOR DE RETORNO POR RR", value: 5120 },
    { label: "VALOR DE RETORNO POR NO-SHOW", value: 0 },
  ],
};

const effectivenessData = [
  { name: "Reachable", value: 80 },
  { name: "Unreachable", value: 20 },
];

const fmtCurrency = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtCurrencyShort = (v: number) =>
  v >= 1000
    ? `R$ ${(v / 1000).toFixed(1).replace(".", ",")}k`
    : fmtCurrency(v);

/* ───── Sub-components ───── */

const ConversionCard = () => {
  const { rate, trend, convertidos, naoConvertidos } = conversionData;
  const total = convertidos + naoConvertidos;

  return (
    <Card className="border-t-2 border-t-primary">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
            Taxa de Conversão
          </CardTitle>
          <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
            <TrendingUp className="h-3 w-3" /> {trend}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-4xl font-bold text-foreground">{rate}%</p>

        <div className="flex h-8 w-full overflow-hidden rounded">
          <div
            className="bg-green-500"
            style={{ width: `${(convertidos / total) * 100}%` }}
          />
          <div
            className="bg-muted"
            style={{ width: `${(naoConvertidos / total) * 100}%` }}
          />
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

const VolumesCard = () => {
  const maxValue = Math.max(...volumeData.map((d) => d.value));

  return (
    <Card className="border-t-2 border-t-primary">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
          Volumes por Categoria
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {volumeData.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="text-foreground font-semibold">{item.value}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted">
              <div
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: `${(item.value / maxValue) * 100}%`,
                  backgroundColor: item.color,
                }}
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
      <CardTitle className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-3xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-primary mt-1">{sub}</p>
    </CardContent>
  </Card>
);

const EffectivenessCard = () => (
  <Card>
    <CardHeader className="pb-1">
      <CardTitle className="text-[10px] uppercase tracking-wider text-primary">
        CONTACT EFFECTIVENESS
      </CardTitle>
    </CardHeader>
    <CardContent className="flex items-center justify-center">
      <div className="relative h-28 w-28">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={effectivenessData}
              innerRadius={38}
              outerRadius={50}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
            >
              <Cell fill="hsl(var(--primary))" />
              <Cell fill="hsl(var(--muted))" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-primary">80%</span>
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Reachable</span>
        </div>
      </div>
    </CardContent>
  </Card>
);

const CostAnalysisCard = () => (
  <Card className="border-t-2 border-t-muted-foreground/30">
    <CardHeader className="pb-2">
      <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
        Efficiency Cost Analysis
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="grid grid-cols-2 gap-4">
        {costData.map((item) => (
          <div key={item.label} className="space-y-2 rounded-lg bg-muted/30 p-3">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.label}</p>
            <p className="text-xl font-bold text-foreground">{fmtCurrency(item.value)}</p>
            <div className="h-1 w-full rounded-full bg-muted">
              <div
                className="h-1 rounded-full"
                style={{
                  width: `${Math.min((item.value / 200) * 100, 100)}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

const ROICard = () => (
  <Card className="border-t-2 border-t-green-500">
    <CardHeader className="pb-2">
      <div className="flex items-center justify-between">
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
          Return on Pipeline (ROI)
        </CardTitle>
        <TrendingUp className="h-4 w-4 text-primary" />
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="flex items-start gap-6">
        {/* ROI Badge */}
        <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-lg border-2 border-green-500">
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground">Total ROI</p>
            <p className="text-xl font-bold text-green-500">{roiData.totalROI}x</p>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          <p className="text-[10px] text-muted-foreground">Potential Revenue vs Acquisition Cost</p>
          <p className="text-2xl font-bold text-foreground">{fmtCurrencyShort(roiData.pipeline)}</p>
          <div className="flex items-center justify-between text-[10px]">
            <div className="h-1.5 flex-1 rounded-full bg-muted mr-2">
              <div className="h-1.5 rounded-full bg-green-500" style={{ width: "75%" }} />
            </div>
            <span className="text-muted-foreground uppercase">In Pipeline</span>
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        {roiData.retornos.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{r.label}</span>
            <span className={r.value > 0 ? "font-semibold text-primary" : "text-muted-foreground"}>
              {fmtCurrency(r.value)}
            </span>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

/* ───── Main Dashboard ───── */

const SdrAnalyticsDashboard = () => {
  return (
    <div className="space-y-6">
      {/* Row 1: Conversão + Volumes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ConversionCard />
        <VolumesCard />
      </div>

      {/* Row 2: Time metrics + Effectiveness */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {timeMetrics.map((t) => (
          <TimeCard key={t.label} {...t} />
        ))}
        <EffectivenessCard />
      </div>

      {/* Row 3: Costs + ROI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CostAnalysisCard />
        <ROICard />
      </div>
    </div>
  );
};

export default SdrAnalyticsDashboard;
