"use client";

import { useParams, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useReuniao, ReuniaoDetailView, ReuniaoDetailSkeleton } from "@/features/reunioes";
import { Button } from "@/shared/ui/button";

export default function ReuniaoRealizadaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading, isError } = useReuniao(id);

  if (isLoading) return <ReuniaoDetailSkeleton />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1.5">
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Button>
        <p className="text-sm text-destructive">Reunião não encontrada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1.5 -ml-2">
        <ChevronLeft className="h-4 w-4" />
        Histórico
      </Button>
      <ReuniaoDetailView reuniao={data} />
    </div>
  );
}
