import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { FunnelData } from "@/hooks/useLeadsDashboard";

interface FunnelStage {
  label: string;
  value: number;
  pct?: string;
  flex: string;
  bg: string;
}

interface ConversionStage {
  from: string;
  to: string;
  rate: number;
}

function buildStages(data: FunnelData): { stages: FunnelStage[]; conversions: ConversionStage[] } {
  const { leads, mql, sql_count, ra, rr, won } = data;
  const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(0)}%` : "—");
  const rate = (a: number, b: number) => (b > 0 ? (a / b) * 100 : -1);

  const stages: FunnelStage[] = [
    { label: "LEADS", value: leads, flex: "flex-1", bg: "bg-primary/10" },
    { label: "MQL", value: mql, pct: pct(mql, leads), flex: "flex-[0.85]", bg: "bg-primary/30" },
    { label: "SQL", value: sql_count, pct: pct(sql_count, mql), flex: "flex-[0.6]", bg: "bg-primary/50" },
    { label: "RA", value: ra, pct: pct(ra, sql_count), flex: "flex-[0.4]", bg: "bg-primary/70" },
    { label: "RR", value: rr, pct: pct(rr, ra), flex: "flex-[0.3]", bg: "bg-primary" },
    { label: "WON", value: won, pct: pct(won, rr), flex: "flex-[0.2]", bg: "bg-green-500" },
  ];

  const conversions: ConversionStage[] = [
    { from: "LEADS", to: "MQL", rate: rate(mql, leads) },
    { from: "MQL", to: "SQL", rate: rate(sql_count, mql) },
    { from: "SQL", to: "RA", rate: rate(ra, sql_count) },
    { from: "RA", to: "RR", rate: rate(rr, ra) },
    { from: "RR", to: "WON", rate: rate(won, rr) },
  ].filter((c) => c.rate >= 0);

  return { stages, conversions };
}

const VERTICAL_WIDTHS = ["100%", "85%", "70%", "55%", "40%", "28%"];

interface FunnelChartProps {
  data?: FunnelData;
  isLoading?: boolean;
}

const FunnelChart = ({ data, isLoading }: FunnelChartProps) => {
  const { stages, conversions } = data ? buildStages(data) : { stages: [], conversions: [] };
  const bestStage = conversions.length > 0 ? conversions.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;
  const worstStage = conversions.length > 0 ? conversions.reduce((a, b) => (b.rate < a.rate ? b : a)) : null;
  const overallCv = data && data.leads > 0 ? ((data.won / data.leads) * 100).toFixed(1) : "0";

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-32 w-full" />
          <div className="flex justify-between">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-32" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardContent className="p-6 space-y-0">
        <div className="flex justify-between items-center mb-6">
          <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">
            Funil de Vendas (Conversion Flow)
          </h4>
          <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400 bg-green-500/10">
            Overall CV: {overallCv}%
          </Badge>
        </div>

        {/* Horizontal layout (md+) */}
        <div className="hidden md:block">
          <div className="relative flex items-center h-32">
            <div className="flex w-full h-full gap-1 items-stretch">
              {stages.map((stage, i) => {
                const isLast = i === stages.length - 1;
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
                    <span className={`text-[10px] font-bold mb-1 ${isDark ? "text-primary-foreground" : "text-primary"}`}>
                      {stage.label}
                    </span>
                    <span className="text-lg font-black text-foreground">
                      {stage.value.toLocaleString("pt-BR")}
                    </span>
                    {stage.pct && (
                      <span className={`text-[9px] font-bold ${isLast ? "text-primary-foreground" : isDark ? "text-foreground/70" : "text-muted-foreground"}`}>
                        {stage.pct}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Vertical funnel layout (< md) */}
        <div className="md:hidden flex flex-col items-center gap-1">
          {stages.map((stage, i) => {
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
                      {stage.value.toLocaleString("pt-BR")}
                    </span>
                    {stage.pct && (
                      <span className={`text-[9px] font-bold ${useWhiteText ? "text-white/70" : "text-muted-foreground"}`}>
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
            Pior etapa: <span className="text-destructive font-bold">{worstStage ? `${worstStage.from} → ${worstStage.to}` : "—"}</span>
          </p>
          <p className="text-[10px] text-muted-foreground">
            Melhor etapa: <span className="text-primary font-bold">{bestStage ? `${bestStage.from} → ${bestStage.to}` : "—"}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default FunnelChart;
