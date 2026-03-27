import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface ClassificationMatrixProps {
  mql1?: number;
  mql2?: number;
  mql3?: number;
  total?: number;
  descarte?: number;
  isLoading?: boolean;
}

const ClassificationMatrix = ({ mql1 = 0, mql2 = 0, mql3 = 0, total = 1, descarte = 0, isLoading }: ClassificationMatrixProps) => {
  const qualified = mql1 + mql2 + mql3;
  const safeTotal = total || 1;

  const classifications = [
    { label: "MQL1 - High Intent", count: mql1, pct: ((mql1 / safeTotal) * 100).toFixed(1), color: "bg-green-500" },
    { label: "MQL2 - Educational", count: mql2, pct: ((mql2 / safeTotal) * 100).toFixed(1), color: "bg-primary" },
    { label: "MQL3 - Cold Outreach", count: mql3, pct: ((mql3 / safeTotal) * 100).toFixed(1), color: "bg-primary/60" },
  ];

  const descarteRate = ((descarte / safeTotal) * 100).toFixed(1);

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardContent className="p-5 space-y-5">
          <Skeleton className="h-4 w-40" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-4 w-32" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardContent className="p-5 space-y-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Classification Matrix
        </h3>

        <div className="space-y-3">
          {classifications.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-1 h-4 rounded-sm ${item.color}`} />
                  <span className="text-xs text-foreground font-medium">{item.label}</span>
                </div>
                <Badge variant="outline" className="text-[10px] border-green-500 text-green-400">
                  {item.count.toLocaleString("pt-BR")} ({item.pct}%)
                </Badge>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full ${item.color}`}
                  style={{ width: `${Math.min(parseFloat(item.pct), 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <span className="text-xs text-muted-foreground">Taxa de Descarte</span>
          <span className="text-sm font-bold text-accent">{descarteRate}%</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClassificationMatrix;
