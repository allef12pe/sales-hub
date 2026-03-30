import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export interface SdrAnalyticsData {
  conversion: { rate: number; trend: string; convertidos: number; naoConvertidos: number };
  volumes: { ra: number; rr: number; assistencia: number; noShow: number };
  time: { avgScheduling: string; avgSchedulingSub: string; avgClosing: string; avgClosingSub: string; avgFirstContact: string; avgFirstContactSub: string };
  effectiveness: number;
  costs: { assistencia: number; ra: number; rr: number; noShow: number };
  roi: { totalROI: number; pipeline: number; retornoAssistencia: number; retornoRA: number; retornoRR: number; retornoNoShow: number };
}

export interface PersonData {
  id: string;
  name: string;
  role: string;
  team?: string;
  avatarUrl?: string;
  metrics: {
    ra: { value: number; total: number };
    rr: { value: number; total: number };
    assistencia: { value: number; total: number };
    faturamentoTotal: number;
  };
  analytics?: SdrAnalyticsData;
}

interface PersonCardProps {
  person: PersonData;
  selected: boolean;
  onToggle: (id: string) => void;
}

const pct = (v: number, t: number) => (t > 0 ? Math.round((v / t) * 100) : 0);

const fmt = (v: number) =>
  v >= 1000
    ? `R$ ${(v / 1000).toFixed(1).replace(".", ",")}k`
    : `R$ ${v.toFixed(0)}`;

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const PersonCard = ({ person, selected, onToggle }: PersonCardProps) => {
  const { metrics } = person;

  return (
    <div
      onClick={() => onToggle(person.id)}
      className={cn(
        "relative cursor-pointer rounded-lg border bg-card p-4 transition-all hover:border-primary/40",
        selected ? "border-primary ring-1 ring-primary/30" : "border-border"
      )}
    >
      <div className="absolute top-3 right-3">
        <Checkbox checked={selected} />
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <Avatar className="h-14 w-14">
          {person.avatarUrl && <AvatarImage src={person.avatarUrl} />}
          <AvatarFallback className="bg-muted text-muted-foreground text-sm font-semibold">
            {initials(person.name)}
          </AvatarFallback>
        </Avatar>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">{person.name}</p>
          <Badge variant="secondary" className="text-[10px] font-medium uppercase tracking-wider">
            {person.role}
          </Badge>
          {person.team && (
            <Badge variant="outline" className="ml-1 text-[10px] font-medium uppercase tracking-wider">
              {person.team}
            </Badge>
          )}
        </div>

        <div className="w-full space-y-2 pt-2 text-xs">
          <MetricRow label="RA" value={metrics.ra.value} total={metrics.ra.total} />
          <MetricRow label="RR" value={metrics.rr.value} total={metrics.rr.total} />
          <MetricRow label="Assist." value={metrics.assistencia.value} total={metrics.assistencia.total} />
          <div className="flex items-center justify-between border-t border-border pt-2 mt-1">
            <span className="text-muted-foreground font-medium">Faturamento</span>
            <span className="font-bold text-primary">{fmt(metrics.faturamentoTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricRow = ({ label, value, total }: { label: string; value: number; total: number }) => {
  const percentage = pct(value, total);
  const exceeded = percentage > 100;
  const met = percentage === 100;

  const valueColor = exceeded ? "text-yellow-400" : met ? "text-green-500" : "text-foreground";
  const barColor = exceeded ? "bg-yellow-400" : met ? "bg-green-500" : "bg-muted-foreground/30";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground">
          <span className={valueColor}>{value}</span>/{total}{" "}
          <span className={valueColor}>({percentage}%)</span>
        </span>
      </div>
      <div className="h-1 w-full rounded-full bg-muted">
        <div
          className={cn("h-1 rounded-full transition-all", barColor)}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
};

export default PersonCard;
