import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageCircle, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { getClassificacao, type LeadCardData } from "./LeadCard";

interface Props {
  lead: LeadCardData | null;
  open: boolean;
  onClose: () => void;
}

export function LeadDetailModal({ lead, open, onClose }: Props) {
  if (!lead) return null;
  const classif = getClassificacao(lead);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Detalhes do Lead
            <Badge variant={classif.variant}>{classif.label}</Badge>
          </DialogTitle>
          <DialogDescription>Informações completas do lead.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Field label="Nome" value={lead.nome} />
          <Field label="Empresa" value={lead.empresa} />
          <Field label="Email" value={(lead as any).email} />
          <Field label="Telefone" value={lead.telefone} />
          <Field label="Faturamento" value={lead.faturamento} />
          <Field label="SDR" value={lead.sdr_name} />
          <Field
            label="Criado em"
            value={format(new Date(lead.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
          />
          <Field label="Lead #" value={lead.lead_number?.toString()} />
        </div>
        <div className="flex gap-2 pt-2">
          {lead.telefone && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                window.open(`https://wa.me/55${lead.telefone!.replace(/\D/g, "")}`, "_blank")
              }
            >
              <MessageCircle className="h-4 w-4 mr-1" /> WhatsApp
            </Button>
          )}
          {lead.nutshell_lead_id && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                window.open(
                  `https://app.nutshell.com/lead/id/${lead.nutshell_lead_id}`,
                  "_blank"
                )
              }
            >
              <ExternalLink className="h-4 w-4 mr-1" /> Nutshell
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="font-medium">{value ?? "—"}</p>
    </div>
  );
}
