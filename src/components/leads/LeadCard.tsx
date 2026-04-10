import { MessageCircle, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export interface LeadCardData {
  id: number;
  nome: string | null;
  empresa: string | null;
  email: string | null;
  telefone: string | null;
  lead_number: number | null;
  nutshell_lead_id: number | null;
  faturamento: string | null;
  possui100k: boolean | null;
  step_submitted: number | null;
  sdr_name: string | null;
  created_at: string;
}

export function getClassificacao(lead: Pick<LeadCardData, "faturamento" | "possui100k" | "step_submitted">): {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
} {
  const fat = lead.faturamento;
  const highFats = [
    "50 A 100MIL", "100 A 250 MIL", "250 A 500 MIL",
    "500 MIL A 1 MILHAO", "1 A 5 MILHOES", "5 A 25 MILHOES",
    "25 A 50 MILHOES", "+50 MILHOES",
  ];
  if (fat && highFats.includes(fat)) return { label: "MQL1", variant: "default" };
  if (lead.possui100k && lead.step_submitted === 2) return { label: "MQL2", variant: "secondary" };
  if (lead.possui100k && lead.step_submitted === 3) return { label: "MQL3", variant: "secondary" };
  return { label: "Descarte", variant: "destructive" };
}

interface LeadCardProps {
  lead: LeadCardData;
  onDetail: (lead: LeadCardData) => void;
  compact?: boolean;
}

export function LeadCard({ lead, onDetail, compact }: LeadCardProps) {
  const classif = getClassificacao(lead);
  const whatsappUrl = lead.telefone
    ? `https://wa.me/55${lead.telefone.replace(/\D/g, "")}`
    : null;
  const nutshellUrl = lead.nutshell_lead_id
    ? `https://app.nutshell.com/lead/id/${lead.nutshell_lead_id}`
    : null;

  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onDetail(lead)}
    >
      <CardContent className={compact ? "p-3 space-y-2" : "p-4 space-y-3"}>
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm truncate">
              {lead.nome ?? `Lead #${lead.lead_number ?? lead.id}`}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {lead.empresa ?? "—"}
            </p>
          </div>
          <Badge variant={classif.variant} className="shrink-0 ml-2 text-xs">
            {classif.label}
          </Badge>
        </div>
        <Separator />
        <div className="text-xs text-muted-foreground space-y-1">
          {lead.sdr_name && (
            <p className="font-medium text-foreground/70">SDR: {lead.sdr_name}</p>
          )}
          <p>{lead.telefone ?? "—"}</p>
          <p className="text-xs">
            {format(new Date(lead.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {whatsappUrl && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={(e) => {
                e.stopPropagation();
                window.open(whatsappUrl, "_blank");
              }}
            >
              <MessageCircle className="h-3.5 w-3.5 text-primary" />
            </Button>
          )}
          {nutshellUrl && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={(e) => {
                e.stopPropagation();
                window.open(nutshellUrl, "_blank");
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
