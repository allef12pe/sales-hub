import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ColumnConfigDropdown } from "./ColumnConfigDropdown";
import { getClassificacao, type LeadCardData } from "./LeadCard";
import type { PaginatedLead } from "@/hooks/useLeadsPaginated";
import type { ColumnDef } from "@/hooks/useLeadsColumnPreferences";

interface Props {
  leads: PaginatedLead[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  isFetching: boolean;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  onDetail: (lead: LeadCardData) => void;
  orderedVisible: string[];
  allColumns: ColumnDef[];
  visibleKeys: string[];
  onToggleColumn: (key: string) => void;
}

function getCellValue(lead: PaginatedLead, key: string): React.ReactNode {
  switch (key) {
    case "lead_number":
      return lead.lead_number ?? "—";
    case "nome":
      return lead.nome ?? "—";
    case "empresa":
      return lead.empresa ?? "—";
    case "telefone":
      return lead.telefone ?? "—";
    case "email":
      return lead.email ?? "—";
    case "sdr_name":
      return lead.sdr_name ?? "—";
    case "status_name":
      return lead.status_name ? (
        <Badge variant="outline" className="text-xs">{lead.status_name}</Badge>
      ) : "—";
    case "classificacao": {
      const c = getClassificacao(lead);
      return <Badge variant={c.variant} className="text-xs">{c.label}</Badge>;
    }
    case "campaign":
      return lead.campaign ?? "—";
    case "source_name":
      return lead.source_name ?? "—";
    case "created_at":
      return format(new Date(lead.created_at), "dd/MM/yy HH:mm", { locale: ptBR });
    default:
      return "—";
  }
}

export function LeadsListView({
  leads, total, page, pageSize, isLoading, isFetching,
  onPageChange, onPageSizeChange, onDetail,
  orderedVisible, allColumns, visibleKeys, onToggleColumn,
}: Props) {
  const totalPages = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Fetching indicator */}
      {isFetching && !isLoading && (
        <Progress value={100} className="h-0.5 w-full rounded-none animate-pulse" />
      )}

      {/* Column config + page size */}
      <div className="flex items-center justify-between px-1 py-2 shrink-0">
        <div className="flex items-center gap-2">
          <ColumnConfigDropdown
            allColumns={allColumns}
            visibleKeys={visibleKeys}
            onToggle={onToggleColumn}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Por página:</span>
          <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
            <SelectTrigger className="w-16 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 min-h-0 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {orderedVisible.map((key) => {
                const col = allColumns.find((c) => c.key === key);
                return (
                  <TableHead key={key} className="text-xs whitespace-nowrap">
                    {col?.label ?? key}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {orderedVisible.map((key) => (
                      <TableCell key={key}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              : leads.map((lead) => (
                  <TableRow
                    key={lead.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onDetail(lead as unknown as LeadCardData)}
                  >
                    {orderedVisible.map((key) => (
                      <TableCell key={key} className="text-xs py-2">
                        {getCellValue(lead, key)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-2 py-3 border-t border-border shrink-0">
        <span className="text-xs text-muted-foreground">
          {total > 0 ? `Mostrando ${from}-${to} de ${total}` : "Nenhum lead encontrado"}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-3 w-3 mr-1" /> Anterior
          </Button>
          <span className="text-xs text-muted-foreground px-2">
            {page} / {totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Próximo <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
