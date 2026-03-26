import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const DATA = [
  { name: "1Novos5Simulação", mql1: 480, mql2: 520, mql3: 320, desqualificado: 80 },
  { name: "1Novos5SimulaMQL1", mql1: 420, mql2: 480, mql3: 280, desqualificado: 120 },
  { name: "ig", mql1: 380, mql2: 420, mql3: 350, desqualificado: 150 },
  { name: "COZINHA-14D-MQL1", mql1: 350, mql2: 380, mql3: 320, desqualificado: 100 },
  { name: "ATACADOQUANTIDADE", mql1: 280, mql2: 320, mql3: 280, desqualificado: 120 },
  { name: "COMPARTILHADO14Dmat...", mql1: 240, mql2: 280, mql3: 220, desqualificado: 90 },
  { name: "ARECOMSUMMITV2", mql1: 200, mql2: 250, mql3: 180, desqualificado: 70 },
];

const LeadsCampanhaChart = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-bold text-foreground">Leads por Campanha (Top 15)</h3>
        <span className="text-[10px] text-muted-foreground border border-border/30 rounded px-2 py-1">
          Total de Leads ▾
        </span>
      </div>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DATA} layout="vertical" barSize={14} barGap={1}>
            <XAxis type="number" tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: "hsl(0,0%,60%)", fontSize: 9 }}
              width={130}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{ backgroundColor: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: 8, fontSize: 11 }}
            />
            <Legend verticalAlign="bottom" iconType="square" iconSize={8} wrapperStyle={{ fontSize: 10, paddingTop: 12 }} />
            <Bar dataKey="mql1" stackId="a" fill="hsl(45,100%,50%)" name="MQL1" />
            <Bar dataKey="mql2" stackId="a" fill="hsl(30,90%,50%)" name="MQL2" />
            <Bar dataKey="mql3" stackId="a" fill="hsl(280,60%,55%)" name="MQL3" />
            <Bar dataKey="desqualificado" stackId="a" fill="hsl(0,0%,40%)" name="DESQUALIFICADO" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CardContent>
  </Card>
);

export default LeadsCampanhaChart;
