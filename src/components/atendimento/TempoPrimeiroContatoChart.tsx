import { Card, CardContent } from "@/components/ui/card";
import { Timer } from "lucide-react";

type Tab = "new_lead" | "criacao";

const DATA: Record<Tab, { value: string; delta: string; desc: string }> = {
  new_lead: { value: "18m", delta: "~3m", desc: "Média geral de primeiro contato" },
  criacao: { value: "14m", delta: "~2m", desc: "Média por data de criação" },
};

const TempoPrimeiroContatoChart = ({ activeTab = "new_lead" as Tab }: { activeTab?: Tab }) => {
  const current = DATA[activeTab];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Tempo até o Primeiro Contato
          </p>
          <Timer className="h-4 w-4 text-primary" />
        </div>
        <div className="flex items-baseline gap-3 mb-1">
          <span className="text-3xl font-black text-foreground">{current.value}</span>
          <span className="text-xs text-primary font-semibold">{current.delta}</span>
        </div>
        <p className="text-[10px] text-muted-foreground">
          {current.desc}
        </p>
      </CardContent>
    </Card>
  );
};

export default TempoPrimeiroContatoChart;
