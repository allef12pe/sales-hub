import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const DATA = [
  { faixa: "<5m", qtd: 185 },
  { faixa: "5-30m", qtd: 320 },
  { faixa: "30m-2h", qtd: 210 },
  { faixa: "2h-6h", qtd: 95 },
  { faixa: ">6h", qtd: 42 },
];

const TempoPrimeiroContatoChart = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-6">
        Tempo até o Primeiro Contato
      </h4>
      <div className="h-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DATA} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
            <XAxis dataKey="faixa" tick={{ fontSize: 10, fill: "#a1a1a1" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#a1a1a1" }} axisLine={false} tickLine={false} hide />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 11,
              }}
            />
            <Bar dataKey="qtd" fill="#facc15" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CardContent>
  </Card>
);

export default TempoPrimeiroContatoChart;
