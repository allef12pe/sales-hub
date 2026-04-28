"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  useReuniao,
  ReuniaoDetailView,
  ReuniaoDetailSkeleton,
} from "@/features/reunioes";

export default function ReuniaoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: reuniao, isLoading, isError } = useReuniao(id);

  return (
    <div className="space-y-6">

      {/* Breadcrumb / back */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground hover:text-foreground -ml-1"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
          Reuniões
        </Button>
      </div>

      {isLoading ? (
        <ReuniaoDetailSkeleton />
      ) : isError ? (
        <div className="flex items-center justify-center py-24 text-sm text-destructive">
          Erro ao carregar reunião. Verifique sua conexão e tente novamente.
        </div>
      ) : reuniao ? (
        <ReuniaoDetailView reuniao={reuniao} />
      ) : null}
    </div>
  );
}
