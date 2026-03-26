import { Card, CardContent } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const DATA = [
  { name: "S1", won: 45, ra: 82, rr: 28 },
  { name: "S2", won: 52, ra: 78, rr: 32 },
  { name: "S3", won: 48, ra: 85, rr: 30 },
  { name: "S4", won: 68, ra: 80, rr: 25 },
  { name: "S5", won: 85, ra: 75, rr: 28 },
  { name: "S6", won: 92, ra: 82, rr: 22 },
];

const CustoRaRrWonChart = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-bold text-foreground">Custo por RA/RR/WON por Período</h3>
        <Legend />
      </div>
      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(0,0%,14%)" />
            <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "hsl(0,0%,7%)", border: "1px solid hsl(0,0%,14%)", borderRadius: 8, fontSize: 11 }}
            />
            <Legend verticalAlign="top" align="right" iconType="plainline" iconSize={16} wrapperStyle={{ fontSize: 10 }} />
            <Line type="monotone" dataKey="won" stroke="hsl(45,100%,50%)" strokeWidth={2.5} dot={false} name="WON" />
            <Line type="monotone" dataKey="ra" stroke="hsl(142,70%,50%)" strokeWidth={2} dot={false} name="RA" />
            <Line type="monotone" dataKey="rr" stroke="hsl(0,70%,65%)" strokeWidth={1.5} dot={false} name="RR" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </CardContent>
  </Card>
);

export default CustoRaRrWonChart;
