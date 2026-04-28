"use client";

import { ReuniaoHistoryTable } from "@/features/reuniao-realizada/components/reuniao-history-table";

export default function HistoryIndicacaoPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Histórico de Reuniões por Indicação</h1>
        <p className="text-sm text-muted-foreground">
          Reuniões realizadas onde o lead veio por indicação.
        </p>
      </div>

      <ReuniaoHistoryTable
        baseParams={{ statusId: "2", source: "indicacao" }}
        detailBasePath="/reunioes"
        emptyMessage="Nenhuma reunião de indicação encontrada."
      />
    </div>
  );
}
