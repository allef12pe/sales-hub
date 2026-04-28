"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface SdrRow {
  sdrId: string;
  sdrNome: string | null;
  ra: number;
  rr: number;
  noShow: number;
  taxaRR: number;
  taxaNoShow: number;
}

interface Props {
  rows: SdrRow[];
}

function Badge({ value, good }: { value: number; good: boolean }) {
  const color = good
    ? "text-emerald-400 bg-emerald-500/10"
    : "text-amber-400 bg-amber-500/10";
  return (
    <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${color}`}>
      {value}%
    </span>
  );
}

export function SdrTable({ rows }: Props) {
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
        <CardTitle className="text-sm font-semibold">Desempenho por SDR</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["SDR", "RA", "RR", "No-Show", "Taxa RR", "Taxa NS"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.sdrId} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-2.5 font-medium">
                    <Link href={`/comercial/prevendas/individual/${r.sdrId}`} className="hover:text-primary transition-colors">
                      {r.sdrNome ?? `SDR ${r.sdrId}`}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.ra}</td>
                  <td className="px-4 py-2.5 text-emerald-400 font-medium">{r.rr}</td>
                  <td className="px-4 py-2.5 text-amber-400">{r.noShow}</td>
                  <td className="px-4 py-2.5">
                    <Badge value={r.taxaRR} good={r.taxaRR >= 50} />
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge value={r.taxaNoShow} good={r.taxaNoShow < 20} />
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
