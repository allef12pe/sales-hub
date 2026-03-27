import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const FUNNEL_STAGES = [
  { label: "LEADS", value: "12,482", flex: "flex-1", bg: "bg-primary/10" },
  { label: "MQL", value: "8,540", pct: "68%", flex: "flex-[0.85]", bg: "bg-primary/30" },
  { label: "SQL", value: "4,120", pct: "48%", flex: "flex-[0.6]", bg: "bg-primary/50" },
  { label: "RA", value: "2,210", pct: "53%", flex: "flex-[0.4]", bg: "bg-primary/70" },
  { label: "RR", value: "1,450", pct: "65%", flex: "flex-[0.3]", bg: "bg-primary" },
  { label: "WON", value: "1,024", pct: "70%", flex: "flex-[0.2]", bg: "bg-green-500" },
];

// Width percentages for vertical funnel (trapezoid effect)
const VERTICAL_WIDTHS = ["100%", "85%", "70%", "55%", "40%", "28%"];

const FunnelChart = () => {
  return (
    <Card className="border-border">
      <CardContent className="p-6 space-y-0">
        <div className="flex justify-between items-center mb-6">
          <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">
            Funil de Vendas (Conversion Flow)
          </h4>
          <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400 bg-green-500/10">
            Overall CV: 8.2%
          </Badge>
        </div>

        {/* Horizontal layout (md+) */}
        <div className="hidden md:block">
          <div className="relative flex items-center h-32">
            <div className="flex w-full h-full gap-1 items-stretch">
              {FUNNEL_STAGES.map((stage, i) => {
                const isLast = i === FUNNEL_STAGES.length - 1;
                const isDark = i >= 2;
                return (
                  <div
                    key={stage.label}
                    className={`${stage.flex} ${stage.bg} flex flex-col justify-center items-center text-center p-2 ${!isLast ? "border-r border-background/50" : ""}`}
                    style={{
                      clipPath:
                        i > 0 && !isLast
                          ? "polygon(8% 0, 100% 0, 92% 50%, 100% 100%, 8% 100%, 0% 50%)"
                          : i === 0
                            ? "polygon(0 0, 100% 0, 92% 50%, 100% 100%, 0 100%)"
                            : "polygon(8% 0, 100% 0, 100% 100%, 8% 100%, 0% 50%)",
                    }}
                  >
                    <span
                      className={`text-[10px] font-bold mb-1 ${isDark ? "text-primary-foreground" : "text-primary"}`}
                    >
                      {stage.label}
                    </span>
                    <span className={`text-lg font-black text-foreground`}>{stage.value}</span>
                    {stage.pct && (
                      <span
                        className={`text-[9px] font-bold ${isLast ? "text-primary-foreground" : isDark ? "text-foreground/70" : "text-muted-foreground"}`}
                      >
                        {stage.pct}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Vertical funnel layout (< md) - true funnel shape */}
        <div className="md:hidden flex flex-col items-center gap-1">
          {FUNNEL_STAGES.map((stage, i) => {
            const isLast = i === FUNNEL_STAGES.length - 1;
            const useWhiteText = i >= 2;
            return (
              <div key={stage.label} className="flex items-center w-full gap-0">
                <span className="text-[10px] font-bold text-foreground w-[42px] text-right shrink-0 pr-2">
                  {stage.label}
                </span>
                <div className="flex-1 flex justify-center">
                  <div
                    className={`${stage.bg} flex items-center justify-center gap-1.5 py-2.5 rounded-sm`}
                    style={{
                      width: VERTICAL_WIDTHS[i],
                      clipPath: "polygon(0 0, 100% 0, 96% 100%, 4% 100%)",
                    }}
                  >
                    <span className={`text-sm font-black ${useWhiteText ? "text-white" : "text-foreground"}`}>
                      {stage.value}
                    </span>
                    {stage.pct && (
                      <span
                        className={`text-[9px] font-bold ${useWhiteText ? "text-white/70" : "text-muted-foreground"}`}
                      >
                        {stage.pct}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-between mt-4 px-2">
          <p className="text-[10px] text-muted-foreground">
            Average cycle: <span className="text-foreground font-bold">14 days</span>
          </p>
          <p className="text-[10px] text-muted-foreground">
            Best Stage: <span className="text-primary font-bold">RR → Won</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default FunnelChart;
