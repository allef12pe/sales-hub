import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { LeadsTopCampaign } from "@/hooks/useLeadsDashboard";

interface TopCampaignsProps {
  data?: LeadsTopCampaign[];
  isLoading?: boolean;
}

const TopCampaigns = ({ data, isLoading }: TopCampaignsProps) => {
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

  const campaigns = data ?? [];
  const maxCount = campaigns[0]?.count ?? 1;

  return (
    <Card className="border-border h-full">
      <CardContent className="p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Top Campaigns by MQL Volume
        </h3>
        <div className="space-y-4">
          {campaigns.map((c) => (
            <div key={c.campaign} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-foreground truncate max-w-[70%]">{c.campaign}</span>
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
          {campaigns.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">Sem dados no período</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TopCampaigns;
