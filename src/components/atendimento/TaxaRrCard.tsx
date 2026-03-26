import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";

const TaxaRrCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-1">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          Taxa de RR
        </p>
        <CheckCircle className="h-4 w-4 text-green-500" />
      </div>
      <p className="text-[9px] text-muted-foreground uppercase tracking-wider mb-2">VS Agendadas</p>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-3xl font-black text-green-500">72%</span>
        <span className="text-xs text-green-500 font-semibold">~5%</span>
      </div>
      <p className="text-[10px] text-muted-foreground mb-3">102 reuniões realizadas</p>
      <div className="w-full h-1.5 bg-muted/20 rounded-full overflow-hidden">
        <div className="h-full bg-green-500 rounded-full" style={{ width: "72%" }} />
      </div>
    </CardContent>
  </Card>
);

export default TaxaRrCard;
