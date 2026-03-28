import { Card, CardContent } from "@/components/ui/card";

interface TicketMedioCardProps {
  faturamentoBlack: number;
  wonCountBlack: number;
  faturamentoXp: number;
  wonCountXp: number;
  faturamentoTotal: number;
  wonCountTotal: number;
  isLoading?: boolean;
}

const fmt = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const TicketMedioCard = ({
  faturamentoBlack, wonCountBlack,
  faturamentoXp, wonCountXp,
  faturamentoTotal, wonCountTotal,
  isLoading,
}: TicketMedioCardProps) => {
  const ticketBlack = wonCountBlack > 0 ? faturamentoBlack / wonCountBlack : 0;
  const ticketXp = wonCountXp > 0 ? faturamentoXp / wonCountXp : 0;
  const ticketGeral = wonCountTotal > 0 ? faturamentoTotal / wonCountTotal : 0;

  const categories = [
    { label: "BLACK", icon: "💎", value: ticketBlack, color: "text-primary" },
    { label: "XP", icon: "⭐", value: ticketXp, color: "text-foreground" },
  ];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
          Ticket Médio
        </span>
        <p className="text-xs text-muted-foreground mt-1 mb-4">Por Categoria</p>
        <div className="space-y-3">
          {categories.map((cat) => (
            <div key={cat.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm">{cat.icon}</span>
                <span className="text-xs font-bold text-foreground">{cat.label}</span>
              </div>
              <span className={`text-sm font-black ${cat.color}`}>
                {isLoading ? "..." : fmt(cat.value)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-3 border-t border-border/30 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground uppercase">Geral</span>
          <span className="text-sm font-black text-primary">
            {isLoading ? "..." : fmt(ticketGeral)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

export default TicketMedioCard;
