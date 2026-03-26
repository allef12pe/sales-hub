import { Card, CardContent } from "@/components/ui/card";

const FLAGS = [
  { label: "Lead Sem DDD", value: 42, color: "#3b82f6", pct: 22 },
  { label: "Agendamento Manual", value: 128, color: "#facc15", pct: 68 },
  { label: "Sem Segmentação", value: 12, color: "#22c55e", pct: 6 },
];

const QuantidadeFlagsList = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-6">
      <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-5">
        Quantidade de Flags
      </h4>
      <div className="space-y-4">
        {FLAGS.map((f) => (
          <div key={f.label} className="flex items-center gap-4">
            <span className="text-xs text-foreground min-w-[160px]">{f.label}</span>
            <div className="flex-1 flex items-center gap-3">
              <span className="text-xs font-bold text-foreground">{f.value}</span>
              <div className="flex-1 h-2 bg-muted/20 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${f.pct}%`, backgroundColor: f.color }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

export default QuantidadeFlagsList;
