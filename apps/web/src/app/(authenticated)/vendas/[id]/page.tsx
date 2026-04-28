"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useVenda, VendaDetailView, VendaDetailSkeleton } from "@/features/vendas";

export default function VendaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: venda, isLoading, isError } = useVenda(id);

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
          Vendas
        </Button>
      </div>

      {isLoading ? (
        <VendaDetailSkeleton />
      ) : isError ? (
        <div className="flex items-center justify-center py-24 text-sm text-destructive">
          Erro ao carregar venda. Verifique sua conexão e tente novamente.
        </div>
      ) : venda ? (
        <VendaDetailView venda={venda} />
      ) : null}
    </div>
  );
}
