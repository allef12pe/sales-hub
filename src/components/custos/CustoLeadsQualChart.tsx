import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const DATA = [
  { name: "MQL1", value: 2400 },
  { name: "MQL2", value: 1800 },
  { name: "MQL3", value: 1200 },
  { name: "QUALIFIED", value: 850 },
  { name: "DISQUAL", value: 320 },
];

const COLORS = [
  "hsl(45,100%,50%)",
  "hsl(45,80%,45%)",
  "hsl(280,60%,55%)",
  "hsl(142,70%,45%)",
  "hsl(0,0%,35%)",
];

const CustoLeadsQualChart = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-bold text-foreground">Custo por Leads Qualificadas</h3>
        <span className="text-[10px] text-muted-foreground">FILTER ≡</span>
      </div>
      <div className="h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DATA} barSize={32}>
            <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,45%)", fontSize: 9 }} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip
              contentStyle={{ backgroundColor: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: 8, fontSize: 11 }}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {DATA.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-8 mt-4 pt-3 border-t border-border/30">
        <div>
          <span className="text-[10px] text-muted-foreground uppercase">CPA Médio</span>
          <p className="text-lg font-black text-primary">R$ 84,20</p>
        </div>
        <div>
          <span className="text-[10px] text-muted-foreground uppercase">CPL Qualified</span>
          <p className="text-lg font-black text-green-400">R$ 312,15</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default CustoLeadsQualChart;
