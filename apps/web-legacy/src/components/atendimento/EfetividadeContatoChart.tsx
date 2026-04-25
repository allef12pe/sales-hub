import { Card, CardContent } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  leadsTotal?: number;
  bantTotal?: number;
  isLoading?: boolean;
}

const COLORS = ["#facc15", "#333333"];

const EfetividadeContatoChart = ({ leadsTotal = 0, bantTotal = 0, isLoading }: Props) => {
  const semContato = Math.max(leadsTotal - bantTotal, 0);
  const data = [
    { name: "Com Contato", value: bantTotal },
    { name: "Sem Contato", value: semContato },
  ];
  const total = bantTotal + semContato;
  const pct = total > 0 ? Math.round((bantTotal / total) * 100) : 0;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest text-center mb-4">
          Efetividade de Contato
        </h4>

        {isLoading ? (
          <Skeleton className="h-[160px] w-full" />
        ) : (
          <>
            <div className="h-[160px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={72}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {data.map((_, i) => (
                      <Cell key={i} fill={COLORS[i]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-foreground">{pct}%</span>
                <span className="text-[9px] font-bold text-primary uppercase tracking-widest">Alcançados</span>
              </div>
            </div>

            <div className="space-y-2 mt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Com Contato</span>
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {bantTotal.toLocaleString("pt-BR")} leads
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Sem Contato</span>
                <span className="text-xs font-bold text-muted-foreground bg-muted/20 px-2 py-0.5 rounded">
                  {semContato.toLocaleString("pt-BR")} leads
                </span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default EfetividadeContatoChart;
