import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

const SPARKLINE = [
  { v: 1.8 }, { v: 1.9 }, { v: 1.7 }, { v: 2.0 }, { v: 1.85 },
  { v: 2.1 }, { v: 1.95 }, { v: 2.15 },
];

const RoasCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
          Return on Ad Spend
        </span>
        <div className="flex items-center gap-1 text-green-400 text-[11px] font-bold">
          <TrendingUp className="h-3 w-3" />
          +12.4%
        </div>
      </div>
      <p className="text-xs text-muted-foreground mb-2">ROAS Global</p>
      <div className="flex items-end gap-4">
        <span className="text-4xl font-black text-foreground tracking-tight">2.15<span className="text-lg">x</span></span>
        <div className="flex-1 h-12">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={SPARKLINE}>
              <defs>
                <linearGradient id="roasGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(45,100%,50%)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="hsl(45,100%,50%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke="hsl(45,100%,50%)" strokeWidth={2} fill="url(#roasGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="flex items-center gap-6 mt-4 pt-3 border-t border-border/30">
        <div>
          <span className="text-[10px] text-muted-foreground uppercase">Normal</span>
          <p className="text-sm font-bold text-foreground">3.45x</p>
        </div>
        <div>
          <span className="text-[10px] text-muted-foreground uppercase">Inv. Total</span>
          <p className="text-sm font-bold text-foreground">R$ 142k</p>
        </div>
        <div>
          <span className="text-[10px] text-muted-foreground uppercase">Conv.</span>
          <p className="text-sm font-bold text-primary">18.2%</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default RoasCard;
