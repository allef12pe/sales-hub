import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  change?: string;
  changeType?: "positive" | "negative";
  borderColor?: string;
}

const KpiCard = ({ title, value, subtitle, change, changeType = "positive", borderColor = "border-t-primary" }: KpiCardProps) => {
  return (
    <Card className={cn("border-t-2", borderColor)}>
      <CardContent className="p-5 space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <p className="text-3xl font-bold text-foreground">{value}</p>
        <div className="flex items-center gap-2">
          {subtitle && (
            <span className="text-xs text-muted-foreground">{subtitle}</span>
          )}
          {change && (
            <Badge
              variant={changeType === "positive" ? "default" : "destructive"}
              className="text-[10px] px-1.5 py-0 gap-0.5"
            >
              {changeType === "positive" ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {change}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default KpiCard;
