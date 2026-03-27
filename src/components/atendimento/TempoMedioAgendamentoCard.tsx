import { Card, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";

type Tab = "new_lead" | "criacao";

const DATA: Record<Tab, { value: string; delta: string; desc: string }> = {
  new_lead: { value: "1.4d", delta: "~0.2d", desc: "Redução de 14% vs mês anterior" },
  criacao: { value: "1.1d", delta: "~0.1d", desc: "Redução de 10% vs mês anterior" },
};

const TempoMedioAgendamentoCard = ({ activeTab = "new_lead" as Tab }: { activeTab?: Tab }) => {
  const current = DATA[activeTab];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Tempo Médio p/ Agendamento
          </p>
          <Clock className="h-4 w-4 text-primary" />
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

export default TempoMedioAgendamentoCard;
