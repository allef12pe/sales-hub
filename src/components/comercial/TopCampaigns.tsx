import { Card, CardContent } from "@/components/ui/card";

const CAMPAIGNS = [
  { name: "Google Search - Enterprise", value: 4102, width: "100%" },
  { name: "LinkedIn - ABM Campaign", value: 2850, width: "69%" },
  { name: "Meta Ads - Scale 2.0", value: 1920, width: "47%" },
  { name: "Organic Content - SEO", value: 1210, width: "30%" },
];

const TopCampaigns = () => {
  return (
    <Card className="border-border h-full">
      <CardContent className="p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Top Campaigns by MQL Volume
        </h3>
        <div className="space-y-4">
          {CAMPAIGNS.map((c) => (
            <div key={c.name} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-foreground">{c.name}</span>
                <span className="text-xs font-bold text-primary">{c.value.toLocaleString()}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: c.width }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default TopCampaigns;
