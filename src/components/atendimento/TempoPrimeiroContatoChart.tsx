import { Card, CardContent } from "@/components/ui/card";
import { Timer } from "lucide-react";

const TempoPrimeiroContatoChart = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          Tempo até o Primeiro Contato
        </p>
        <Timer className="h-4 w-4 text-primary" />
      </div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-3xl font-black text-foreground">18m</span>
        <span className="text-xs text-primary font-semibold">~3m</span>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Média geral de primeiro contato
      </p>
    </CardContent>
  </Card>
);

export default TempoPrimeiroContatoChart;
