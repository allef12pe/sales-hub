import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Calendar, Filter, ChevronLeft, ChevronRight, Download } from "lucide-react";

/* ── Mock Data ── */

const PAINEL_A_DATA = [
  { name: "Qualificadas", value: 8575 },
  { name: "Desqualificadas", value: 12121 },
];

const PAINEL_B_DATA = [
  { name: "Qualificadas", value: 8575 },
  { name: "Desqualificadas", value: 12121 },
];

const FILTERS = [
  { label: "Período", icon: Calendar },
  { label: "Categoria", icon: Filter },
  { label: "Faturamento", icon: Filter },
  { label: "Possui 100k", icon: Filter },
  { label: "Campanha", icon: Filter },
];

const FILTERS_ROW2 = [
  { label: "Conjunto de Anúncios", icon: Filter },
  { label: "Anúncio", icon: Filter },
];

/* ── Filter Bar ── */

const FilterBar = () => (
  <div className="space-y-2">
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((f) => (
        <Button key={f.label} variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-border/50 bg-transparent text-muted-foreground hover:text-foreground">
          <f.icon className="h-3 w-3" />
          {f.label}
        </Button>
      ))}
    </div>
    <div className="flex flex-wrap gap-2">
      {FILTERS_ROW2.map((f) => (
        <Button key={f.label} variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-border/50 bg-transparent text-muted-foreground hover:text-foreground">
          <f.icon className="h-3 w-3" />
          {f.label}
        </Button>
      ))}
    </div>
  </div>
);

/* ── Donut Panel ── */

interface DonutPanelProps {
  title: string;
  data: { name: string; value: number }[];
  colors: [string, string];
}

const DonutPanel = ({ title, data, colors }: DonutPanelProps) => {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold" style={{ color: colors[0] }}>{title}</h3>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground">
          <Download className="h-3 w-3" />
          CSV
        </Button>
      </div>

      <FilterBar />

      <Card className="border-border/30 bg-card">
        <CardContent className="p-6">
          <p className="text-center text-xs text-muted-foreground mb-4">Qualificadas vs Desqualificadas</p>

          <div className="flex items-center justify-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="w-[180px] h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {data.map((_, i) => (
                      <Cell key={i} fill={colors[i]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [value.toLocaleString("pt-BR"), ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Labels above/below chart */}
          <div className="flex justify-around text-xs mt-2">
            {data.map((d, i) => (
              <span key={d.name} className="font-bold" style={{ color: colors[i] }}>
                {d.value.toLocaleString("pt-BR")}
              </span>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4">
            {data.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: colors[i] }} />
                <span className="text-[11px] text-muted-foreground">{d.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/* ── Main Component ── */

const ComparacaoPaineis = () => {
  const [metrica, setMetrica] = useState("qualificadas");

  const COLORS_A: [string, string] = ["hsl(var(--primary))", "hsl(var(--muted-foreground) / 0.4)"];
  const COLORS_B: [string, string] = ["hsl(210, 100%, 60%)", "hsl(var(--muted-foreground) / 0.4)"];

  const barData = [
    {
      name: "Painel A",
      value: metrica === "qualificadas" ? PAINEL_A_DATA[0].value : PAINEL_A_DATA[1].value,
      fill: "hsl(var(--primary))",
    },
    {
      name: "Painel B",
      value: metrica === "qualificadas" ? PAINEL_B_DATA[0].value : PAINEL_B_DATA[1].value,
      fill: "hsl(210, 100%, 60%)",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Two panels side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DonutPanel title="Painel A" data={PAINEL_A_DATA} colors={COLORS_A} />
        <DonutPanel title="Painel B" data={PAINEL_B_DATA} colors={COLORS_B} />
      </div>

      {/* Difference chart */}
      <Card className="border-border/30 bg-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-sm font-medium text-muted-foreground">Gráfico de Diferença</h4>
            <Select value={metrica} onValueChange={setMetrica}>
              <SelectTrigger className="w-[160px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="qualificadas">Qualificadas</SelectItem>
                <SelectItem value="desqualificadas">Desqualificadas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="h-[140px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  domain={[0, 10000]}
                  tickFormatter={(v) => v.toLocaleString("pt-BR")}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  width={60}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [value.toLocaleString("pt-BR"), ""]}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={28}>
                  {barData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ComparacaoPaineis;
