import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { LeadsTopCampaign, LeadsTopSource } from "@/hooks/useLeadsDashboard";

interface TopCampaignsProps {
  data?: LeadsTopCampaign[];
  sourceData?: LeadsTopSource[];
  isLoading?: boolean;
}

const TopCampaigns = ({ data, sourceData, isLoading }: TopCampaignsProps) => {
  const [view, setView] = useState<"campaign" | "source">("campaign");

  if (isLoading) {
    return (
      <Card className="border-border h-full">
        <CardContent className="p-5 space-y-4">
          <Skeleton className="h-4 w-48" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const items =
    view === "campaign"
      ? (data ?? []).map((c) => ({ name: c.campaign, count: c.count }))
      : (sourceData ?? []).map((s) => ({ name: s.source, count: s.count }));

  const maxCount = items[0]?.count ?? 1;

  return (
    <Card className="border-border h-full">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Top Campaigns / Sources
          </h3>
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => v && setView(v as "campaign" | "source")}
            size="sm"
            className="h-7"
          >
            <ToggleGroupItem value="campaign" className="text-[10px] px-2 h-6">
              Campanha
            </ToggleGroupItem>
            <ToggleGroupItem value="source" className="text-[10px] px-2 h-6">
              Source
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="space-y-4">
          {items.map((c) => (
            <div key={c.name} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-foreground truncate max-w-[70%]">{c.name}</span>
                <span className="text-xs font-bold text-primary">{c.count.toLocaleString("pt-BR")}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(c.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">Sem dados no período</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TopCampaigns;
