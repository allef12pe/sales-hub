import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PaginatedWon } from "@/hooks/useWonsPaginated";

interface Props {
  venda: PaginatedWon | null;
  open: boolean;
  onClose: () => void;
}

export function VendaDetailModal({ venda, open, onClose }: Props) {
  if (!venda) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Detalhes da Venda
            <Badge variant="outline">{venda.status_nome}</Badge>
          </DialogTitle>
          <DialogDescription>Informações completas da venda e do lead.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Lead</p>
              <p className="font-medium">{venda.lead_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Empresa</p>
              <p className="font-medium">{venda.lead_empresa ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Closer</p>
              <p className="font-medium">{venda.closer_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">SDR</p>
              <p className="font-medium">{venda.sdr_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Produto</p>
              <p className="font-medium">{venda.produto_nome ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Valor</p>
              <p className="font-medium">
                {venda.valor != null
                  ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(venda.valor)
                  : "—"}
              </p>
            </div>
            {venda.cashback != null && venda.cashback > 0 && (
              <div>
                <p className="text-muted-foreground text-xs">Cashback</p>
                <p className="font-medium">
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(venda.cashback)}
                </p>
              </div>
            )}
            {venda.data_won && (
              <div>
                <p className="text-muted-foreground text-xs">Data da venda</p>
                <p className="font-medium">{format(new Date(venda.data_won), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
              </div>
            )}
            {venda.creator_nome && (
              <div>
                <p className="text-muted-foreground text-xs">Criado por</p>
                <p className="font-medium">{venda.creator_nome}</p>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {venda.lead_id && (
              <Button size="sm" variant="outline" onClick={() => window.open(`/leads/${venda.lead_number}`, "_blank")}>
                Ver Lead
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
