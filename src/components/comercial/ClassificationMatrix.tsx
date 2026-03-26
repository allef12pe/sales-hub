import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const CLASSIFICATIONS = [
  { label: "MQL1 - High Intent", success: "32%", color: "bg-green-500", barWidth: "32%" },
  { label: "MQL2 - Educational", success: "16%", color: "bg-primary", barWidth: "16%" },
  { label: "MQL3 - Cold Outreach", success: "8%", color: "bg-primary/60", barWidth: "8%" },
];

const ClassificationMatrix = () => {
  return (
    <Card className="border-border">
      <CardContent className="p-5 space-y-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Classification Matrix
        </h3>

        <div className="space-y-3">
          {CLASSIFICATIONS.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-1 h-4 rounded-sm ${item.color}`} />
                  <span className="text-xs text-foreground font-medium">{item.label}</span>
                </div>
                <Badge variant="outline" className="text-[10px] border-green-500 text-green-400">
                  Success: {item.success}
                </Badge>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full ${item.color}`}
                  style={{ width: item.barWidth }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <span className="text-xs text-muted-foreground">Disqualification Rate</span>
          <span className="text-sm font-bold text-accent">24.8%</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClassificationMatrix;
