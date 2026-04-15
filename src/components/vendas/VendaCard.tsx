import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DollarSign, User, Users, Calendar, Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { PaginatedWon } from "@/hooks/useWonsPaginated";

const STATUS_COLORS: Record<string, string> = {
  "Processo Iniciado": "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "Aguardando Pagamento": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "Validação do Financeiro": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  "Assinatura do contrato": "bg-orange-500/10 text-orange-600 border-orange-500/20",
  "Validação do Jurídico": "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
  "Finalizado": "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
};

interface Props {
  venda: PaginatedWon;
  onDetail: (v: PaginatedWon) => void;
}

export function VendaCard({ venda, onDetail }: Props) {
  const statusColor = STATUS_COLORS[venda.status_nome] ?? "bg-muted text-muted-foreground";

  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onDetail(venda)}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm truncate">
                {venda.lead_nome ?? `Lead #${venda.lead_number}`}
              </p>
              <span className="text-[10px] text-muted-foreground font-mono">#{venda.lead_number}</span>
            </div>
            <p className="text-xs text-muted-foreground truncate">{venda.lead_empresa ?? "—"}</p>
          </div>
          <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 shrink-0 ${statusColor}`}>
            {venda.status_nome}
          </Badge>
        </div>

        <Separator />

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {venda.data_won && (
            <div className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>{format(new Date(venda.data_won), "dd/MM/yyyy", { locale: ptBR })}</span>
            </div>
          )}
          {venda.valor != null && (
            <div className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              <span className="font-medium text-foreground">
                {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(venda.valor)}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            <span className="truncate max-w-[120px]">{venda.closer_nome ?? "—"}</span>
          </div>
          {venda.sdr_nome && (
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              <span className="truncate max-w-[120px]">{venda.sdr_nome}</span>
            </div>
          )}
          {venda.produto_nome && venda.produto_nome !== "—" && (
            <div className="flex items-center gap-1">
              <Package className="h-3.5 w-3.5" />
              <span className="truncate max-w-[100px]">{venda.produto_nome}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
