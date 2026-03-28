import { Card, CardContent } from "@/components/ui/card";
import { Timer } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  avgDays?: number;
  isLoading?: boolean;
}

const formatTime = (days: number) => {
  if (days < 1) return `${Math.round(days * 24)}h`;
  return `${days.toFixed(1)}d`;
};

const TempoPrimeiroContatoChart = ({ avgDays = 0, isLoading }: Props) => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          PRIMEIRO CONTATO
        </p>
        <Timer className="h-4 w-4 text-primary" />
      </div>
      {isLoading ? (
        <Skeleton className="h-9 w-24" />
      ) : (
        <>
          <span className="text-3xl font-black text-foreground">{formatTime(avgHours)}</span>
          <p className="text-[10px] text-muted-foreground mt-1">
            Tempo médio da criação do lead até o BANT
          </p>
        </>
      )}
    </CardContent>
  </Card>
);

export default TempoPrimeiroContatoChart;
