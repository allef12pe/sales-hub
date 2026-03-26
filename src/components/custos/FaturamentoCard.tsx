import { Card, CardContent } from "@/components/ui/card";

const FaturamentoCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
        Faturamento Total
      </span>
      <p className="text-3xl font-black text-foreground mt-3 mb-6">R$ 687.240</p>
      <div className="w-full bg-muted rounded-full h-2 mb-2">
        <div className="bg-primary h-2 rounded-full" style={{ width: "72%" }} />
      </div>
      <span className="text-[10px] text-muted-foreground">72% da meta mensal</span>
    </CardContent>
  </Card>
);

export default FaturamentoCard;
