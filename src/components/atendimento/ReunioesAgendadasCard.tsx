import { Card, CardContent } from "@/components/ui/card";
import { CalendarCheck } from "lucide-react";

const ReunioesAgendadasCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          Reuniões Agendadas
        </p>
        <CalendarCheck className="h-4 w-4 text-primary" />
      </div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-3xl font-black text-foreground">142</span>
        <span className="text-xs text-primary font-semibold">~12%</span>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Meta: 150 (94.6%)
      </p>
    </CardContent>
  </Card>
);

export default ReunioesAgendadasCard;
