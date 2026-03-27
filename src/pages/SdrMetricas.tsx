import { useState } from "react";
import { CalendarDays, Filter, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  AreaChart, Area,
} from "recharts";

const VOLUME_DATA = [
  { day: "1", value: 28 }, { day: "2", value: 32 }, { day: "3", value: 35 },
  { day: "4", value: 40 }, { day: "5", value: 55 }, { day: "6", value: 70 },
  { day: "7", value: 85 }, { day: "8", value: 90 }, { day: "9", value: 78 },
  { day: "10", value: 95 }, { day: "11", value: 60 }, { day: "12", value: 42 },
  { day: "13", value: 38 }, { day: "14", value: 50 }, { day: "15", value: 72 },
  { day: "16", value: 80 }, { day: "17", value: 68 }, { day: "18", value: 75 },
  { day: "19", value: 82 }, { day: "20", value: 88 }, { day: "21", value: 92 },
  { day: "22", value: 85 }, { day: "23", value: 78 },
];

const LATENCY_DATA = [
  { day: "SEG", value: 22 }, { day: "TER", value: 20 },
  { day: "QUA", value: 18 }, { day: "QUI", value: 16 },
  { day: "SEX", value: 15 }, { day: "HOJE", value: 18 },
];

const VOLUME_FILTERS = ["Por RR", "Por RA", "Won", "Ligações"];

const ALERTS = [
  { label: "NO-SHOW\n", leads: 24, color: "bg-red-500", pct: 85 },
  { label: "SEM FOLLOW-UP ", leads: 12, color: "bg-yellow-500", pct: 55 },
  { label: "Tempo em Fila Alto", leads: 8, color: "bg-yellow-500", pct: 35 },
];

const SdrMetricas = () => {
  const [activeFilter, setActiveFilter] = useState("Por RR");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-lg font-semibold text-foreground tracking-tight">
          Métricas dos SDRs
        </h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="gap-2 text-xs rounded-full px-4 border-border/50 bg-card hover:bg-muted">
            <CalendarDays className="h-3.5 w-3.5" />
            Período
          </Button>
          <Button variant="outline" size="sm" className="gap-2 text-xs rounded-full px-4 border-border/50 bg-card hover:bg-muted">
            <Filter className="h-3.5 w-3.5" />
            SDR
          </Button>
          <Button variant="outline" size="sm" className="gap-2 text-xs rounded-full px-4 border-border/50 bg-card hover:bg-muted">
            <Filter className="h-3.5 w-3.5" />
            Time
          </Button>
        </div>
      </div>

      {/* Indicadores Quantitativos */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 gap-2">
          <div>
            <h2 className="text-sm font-bold text-foreground">Indicadores Quantitativos</h2>
            <p className="text-xs text-muted-foreground">Visão geral de volumetria e conversão do funil</p>
          </div>
          <div className="flex items-center gap-1.5">
            {VOLUME_FILTERS.map((f) => (
              <Button
                key={f}
                variant={activeFilter === f ? "default" : "outline"}
                size="sm"
                className="text-xs h-7 px-3"
                onClick={() => setActiveFilter(f)}
              >
                {f}
              </Button>
            ))}
          </div>
        </div>

        <Card className="border-border/30">
          <CardContent className="p-5">
            <div className="flex items-center gap-4 mb-4">
              <span className="text-4xl font-black text-foreground">1,284</span>
              <Badge className="gap-1 text-xs bg-emerald-500/20 text-emerald-400 border-0">
                <TrendingUp className="h-3 w-3" />
                +12.5%
              </Badge>
              <span className="ml-auto text-xs text-muted-foreground hidden sm:block">
                Volume Diário – Outubro 2023
              </span>
            </div>
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={VOLUME_DATA} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.2} vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom 3 cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Efetividade de Contato */}
        <Card className="border-border/30">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold text-foreground mb-6">Efetividade de Contato</h3>
            <div className="flex justify-center mb-6">
              <div className="relative w-[160px] h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[{ value: 76 }, { value: 24 }]}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={72}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell fill="#22c55e" />
                      <Cell fill="hsl(var(--muted))" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-foreground">76%</span>
                  <span className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold">Taxa Contato</span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-around">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Contato Realizado</p>
                  <p className="text-lg font-bold text-foreground">842</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Sem Contato</p>
                  <p className="text-lg font-bold text-foreground">210</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Alertas & Flags */}
        <Card className="border-border/30">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold text-foreground mb-6">Alertas & Flags</h3>
            <div className="space-y-4 mb-6">
              {ALERTS.map((a) => (
                <div key={a.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold uppercase tracking-wide text-foreground">{a.label}</span>
                    <span className="text-xs text-muted-foreground">{a.leads} leads</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted">
                    <div className={`h-full rounded-full ${a.color}`} style={{ width: `${a.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/30 rounded-lg p-3 text-center">
                <p className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-1">Total Alertas</p>
                <p className="text-2xl font-black text-foreground">44</p>
              </div>
              <div className="bg-muted/30 rounded-lg p-3 text-center">
                <p className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-1">Ações Pendentes</p>
                <p className="text-2xl font-black text-foreground">18</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Análise de Latência */}
        <Card className="border-border/30">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold text-foreground mb-4">Análise de Latência</h3>
            <div className="mb-4">
              <p className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-1">
                Tempo Médio para 1º Contato
              </p>
              <span className="text-3xl font-black text-foreground">18<span className="text-lg">m</span></span>
            </div>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={LATENCY_DATA}>
                  <defs>
                    <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.2} vertical={false} />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={(props: any) => {
                      const { x, y, payload } = props;
                      const item = LATENCY_DATA.find((d) => d.day === payload.value);
                      return (
                        <g transform={`translate(${x},${y})`}>
                          <text x={0} y={0} dy={12} textAnchor="middle" fontSize={10} fill="hsl(var(--muted-foreground))">
                            {payload.value}
                          </text>
                          <text x={0} y={0} dy={24} textAnchor="middle" fontSize={9} fill="hsl(var(--muted-foreground))" opacity={0.7}>
                            ({item?.value}m)
                          </text>
                        </g>
                      );
                    }}
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                    formatter={(value: number) => [`${value}m`, "Latência"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--primary))"
                    fill="url(#latencyGrad)"
                    strokeWidth={2}
                    activeDot={{ r: 5, stroke: "hsl(var(--primary))", strokeWidth: 2, fill: "hsl(var(--primary))" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SdrMetricas;
