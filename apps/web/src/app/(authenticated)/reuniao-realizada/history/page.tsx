"use client";

import { ReuniaoHistoryTable } from "@/features/reuniao-realizada/components/reuniao-history-table";

export default function ReuniaoRealizadaHistoryPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Histórico de Reuniões Realizadas</h1>
        <p className="text-sm text-muted-foreground">
          Todas as reuniões com status Realizada (RR).
        </p>
      </div>

      <ReuniaoHistoryTable
        baseParams={{ statusId: "2" }}
        detailBasePath="/reunioes"
        emptyMessage="Nenhuma reunião realizada encontrada."
      />
    </div>
  );
}
