import { Card, CardContent } from "@/components/ui/card";

const CATEGORIES = [
  { label: "BLACK", icon: "💎", value: "R$ 12k", color: "text-primary" },
  { label: "XP", icon: "⭐", value: "R$ 4.2k", color: "text-foreground" },
];

const TicketMedioCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
        Ticket Médio
      </span>
      <p className="text-xs text-muted-foreground mt-1 mb-4">Por Categoria</p>
      <div className="space-y-3">
        {CATEGORIES.map((cat) => (
          <div key={cat.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm">{cat.icon}</span>
              <span className="text-xs font-bold text-foreground">{cat.label}</span>
            </div>
            <span className={`text-sm font-black ${cat.color}`}>{cat.value}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-3 border-t border-border/30 flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground uppercase">Geral</span>
        <span className="text-sm font-black text-primary">R$ 6.8k</span>
      </div>
    </CardContent>
  </Card>
);

export default TicketMedioCard;
