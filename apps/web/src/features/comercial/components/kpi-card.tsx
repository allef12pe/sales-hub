import { Card, CardContent } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: "default" | "green" | "amber" | "red";
}

const COLOR_MAP = {
  default: "text-foreground",
  green: "text-emerald-400",
  amber: "text-amber-400",
  red: "text-destructive",
};

export function KpiCard({ label, value, sub, color = "default" }: KpiCardProps) {
  return (
    <Card className="bg-card">
      <CardContent className="p-5">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className={`text-2xl font-bold ${COLOR_MAP[color]}`}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export function KpiCardSkeleton() {
  return (
    <Card className="bg-card animate-pulse">
      <CardContent className="p-5 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-3 w-20" />
      </CardContent>
    </Card>
  );
}
