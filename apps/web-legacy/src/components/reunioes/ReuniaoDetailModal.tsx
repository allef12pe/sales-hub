import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Video } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PaginatedReuniao } from "@/hooks/useReunioesPaginated";

interface Props {
  reuniao: PaginatedReuniao | null;
  open: boolean;
  onClose: () => void;
}

export function ReuniaoDetailModal({ reuniao, open, onClose }: Props) {
  if (!reuniao) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Detalhes da Reunião
            <Badge variant="outline">{reuniao.status_label}</Badge>
            {reuniao.tipo_nome !== "—" && <Badge variant="secondary">{reuniao.tipo_nome}</Badge>}
          </DialogTitle>
          <DialogDescription>Informações completas da reunião e do lead.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Lead</p>
              <p className="font-medium">{reuniao.lead_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Empresa</p>
              <p className="font-medium">{reuniao.lead_empresa ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Email</p>
              <p className="font-medium">{reuniao.lead_email ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Telefone</p>
              <p className="font-medium">{reuniao.lead_telefone ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Faturamento</p>
              <p className="font-medium">{reuniao.lead_faturamento ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Closer</p>
              <p className="font-medium">{reuniao.closer_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Agendada para</p>
              <p className="font-medium">{format(new Date(reuniao.data_inicial_agendada), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
            </div>
            {reuniao.data_realizada && (
              <div>
                <p className="text-muted-foreground text-xs">Realizada em</p>
                <p className="font-medium">{format(new Date(reuniao.data_realizada), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
              </div>
            )}
            {reuniao.duracao && (
              <div>
                <p className="text-muted-foreground text-xs">Duração</p>
                <p className="font-medium">{reuniao.duracao} min</p>
              </div>
            )}
            {reuniao.creator_nome && (
              <div>
                <p className="text-muted-foreground text-xs">Marcou</p>
                <p className="font-medium">{reuniao.creator_nome}</p>
              </div>
            )}
          </div>
          {reuniao.observacoes && (
            <div>
              <p className="text-muted-foreground text-xs mb-1">Observações</p>
              <p className="text-sm bg-muted/50 p-2 rounded">{reuniao.observacoes}</p>
            </div>
          )}
          <div className="flex gap-2">
            {reuniao.link_reuniao && (
              <Button size="sm" variant="outline" onClick={() => window.open(reuniao.link_reuniao!, "_blank")}>
                <Video className="h-4 w-4 mr-1" /> Google Meet
              </Button>
            )}
            {reuniao.link_gravacao && (
              <Button size="sm" variant="outline" onClick={() => window.open(reuniao.link_gravacao!, "_blank")}>
                Gravação
              </Button>
            )}
            {reuniao.lead_id && (
              <Button size="sm" variant="outline" onClick={() => window.open(`https://app.nutshell.com/lead/id/${reuniao.lead_id}`, "_blank")}>
                Nutshell
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
