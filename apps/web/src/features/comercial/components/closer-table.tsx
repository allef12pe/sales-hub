"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface CloserRow {
  closerId: string;
  closerNome: string | null;
  rr: number;
  won: number;
  valorTotal: string;
  taxaWon: number;
}

interface Props {
  rows: CloserRow[];
}

function RateBadge({ value, good }: { value: number; good: boolean }) {
  const color = good
    ? "text-emerald-400 bg-emerald-500/10"
    : "text-amber-400 bg-amber-500/10";
  return (
    <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${color}`}>
      {value}%
    </span>
  );
}

function fmt(valor: string): string {
  const n = parseFloat(valor);
  if (isNaN(n)) return "—";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function CloserTable({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <Card className="bg-card">
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Nenhum dado disponível para o período.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Desempenho por Closer</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["Closer", "RR", "Won", "Valor Total", "Taxa Won"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.closerId} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-2.5 font-medium">
                    <Link
                      href={`/comercial/closer/individual/${r.closerId}`}
                      className="hover:text-primary transition-colors"
                    >
                      {r.closerNome ?? `Closer ${r.closerId}`}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.rr}</td>
                  <td className="px-4 py-2.5 text-emerald-400 font-medium">{r.won}</td>
                  <td className="px-4 py-2.5 font-medium">{fmt(r.valorTotal)}</td>
                  <td className="px-4 py-2.5">
                    <RateBadge value={r.taxaWon} good={r.taxaWon >= 30} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
