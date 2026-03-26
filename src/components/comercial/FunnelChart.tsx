import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const FUNNEL_STAGES = [
  { label: "LEADS", value: "12,482", width: "100%", color: "hsl(45, 100%, 50%)" },
  { label: "MQL", value: "8,540", sub: "68%", width: "85%", color: "hsl(45, 90%, 42%)" },
  { label: "SQL", value: "4,120", sub: "48%", width: "68%", color: "hsl(45, 80%, 34%)" },
  { label: "SA", value: "2,210", sub: "54%", width: "52%", color: "hsl(45, 70%, 28%)" },
  { label: "SO", value: "1,450", sub: "66%", width: "38%", color: "hsl(45, 60%, 22%)" },
  { label: "WON", value: "1,024", sub: "70%", width: "28%", color: "hsl(45, 50%, 18%)" },
];

const FunnelChart = () => {
  return (
    <Card className="border-border">
      <CardContent className="p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Funil de Vendas (Conversion Flow)
          </h3>
          <Badge variant="outline" className="text-[10px] border-green-500 text-green-400">
            Overall CV 8.2%
          </Badge>
        </div>

        <div className="flex items-end gap-1 h-28">
          {FUNNEL_STAGES.map((stage, i) => (
            <div key={stage.label} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-[9px] text-primary font-medium">{stage.label}</span>
              <div
                className="w-full rounded-sm flex items-center justify-center min-h-[2.5rem] relative"
                style={{
                  backgroundColor: stage.color,
                  height: `${100 - i * 12}%`,
                  clipPath: i < FUNNEL_STAGES.length - 1
                    ? "polygon(0 0, 100% 0, 95% 100%, 5% 100%)"
                    : "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
                }}
              >
                <span className="text-foreground font-bold text-sm drop-shadow-md">
                  {stage.value}
                </span>
              </div>
              {stage.sub && (
                <span className="text-[9px] text-muted-foreground">{stage.sub}</span>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span className="text-xs text-muted-foreground">
            Average cycle: <span className="text-foreground font-medium">14 days</span>
          </span>
          <span className="text-xs text-muted-foreground">
            Best Stage: <span className="text-primary font-medium">SA → Won</span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

export default FunnelChart;
