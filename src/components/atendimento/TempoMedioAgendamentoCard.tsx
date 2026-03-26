import { Card, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";

const TempoMedioAgendamentoCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          Tempo Médio p/ Agendamento
        </p>
        <Clock className="h-4 w-4 text-primary" />
      </div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-3xl font-black text-foreground">1.4d</span>
        <span className="text-xs text-primary font-semibold">~0.2d</span>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Redução de 14% vs mês anterior
      </p>
    </CardContent>
  </Card>
);

export default TempoMedioAgendamentoCard;
