import { Card, CardContent } from "@/components/ui/card";
import { CalendarCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  value?: number;
  isLoading?: boolean;
}

const ReunioesAgendadasCard = ({ value = 0, isLoading }: Props) => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          Reuniões Agendadas
        </p>
        <CalendarCheck className="h-4 w-4 text-primary" />
      </div>
      {isLoading ? (
        <Skeleton className="h-9 w-24" />
      ) : (
        <span className="text-3xl font-black text-foreground">
          {value.toLocaleString("pt-BR")}
        </span>
      )}
    </CardContent>
  </Card>
);

export default ReunioesAgendadasCard;
