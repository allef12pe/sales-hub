import { type ListLeadsResponse } from "@sales-hub/contracts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Skeleton,
} from "@/shared/ui";
import Link from "next/link";
import { formatDistanceToNow } from "@/shared/lib/date";

// ─── Loading skeleton ─────────────────────────────────────────────────────────

export function LeadsTableSkeleton() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {["#", "Nome", "Empresa", "E-mail", "Status", "Etapa", "SDR", "Criado em"].map(
            (h) => (
              <TableHead key={h}>{h}</TableHead>
            ),
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 10 }).map((_, i) => (
          <TableRow key={i}>
            {Array.from({ length: 8 }).map((_, j) => (
              <TableCell key={j}>
                <Skeleton className="h-4 w-full" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
      <p className="text-sm">
        {hasSearch
          ? "Nenhum lead encontrado para essa busca."
          : "Nenhum lead cadastrado ainda."}
      </p>
    </div>
  );
}

// ─── Tabela principal ─────────────────────────────────────────────────────────

interface LeadsTableProps {
  data: ListLeadsResponse;
  search: string;
}

export function LeadsTable({ data, search }: LeadsTableProps) {
  if (data.data.length === 0) {
    return <EmptyState hasSearch={search.trim().length > 0} />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          <TableHead>Nome</TableHead>
          <TableHead>Empresa</TableHead>
          <TableHead>E-mail</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Etapa</TableHead>
          <TableHead>SDR</TableHead>
          <TableHead className="text-right">Criado em</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.data.map((lead) => (
          <TableRow key={lead.id}>
            <TableCell className="font-mono text-muted-foreground">
              {lead.leadNumber ? (
                <Link
                  href={`/leads/${lead.leadNumber}`}
                  className="hover:underline hover:text-foreground"
                >
                  #{lead.leadNumber}
                </Link>
              ) : (
                "—"
              )}
            </TableCell>

            <TableCell className="font-medium">
              {lead.leadNumber ? (
                <Link
                  href={`/leads/${lead.leadNumber}`}
                  className="hover:underline"
                >
                  {lead.nome ?? "—"}
                </Link>
              ) : (
                lead.nome ?? "—"
              )}
            </TableCell>

            <TableCell>{lead.empresa ?? "—"}</TableCell>

            <TableCell className="text-muted-foreground">
              {lead.email ?? "—"}
            </TableCell>

            <TableCell>
              {lead.status ? (
                <Badge variant="secondary">{lead.status.status}</Badge>
              ) : (
                "—"
              )}
            </TableCell>

            <TableCell>{lead.etapa?.nome ?? "—"}</TableCell>

            <TableCell className="text-muted-foreground">
              {lead.sdrName ?? "—"}
            </TableCell>

            <TableCell className="text-right text-muted-foreground text-xs">
              {formatDistanceToNow(lead.createdAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
