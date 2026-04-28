"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { ReuniaoFeedbackForm } from "@/features/reuniao-realizada";
import { useReuniaoFeedback } from "@/features/reuniao-realizada";

export default function ReuniaoFeedbackPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading, isError } = useReuniaoFeedback(id ?? null);

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">Feedback da Reunião</h1>
          <p className="text-sm text-muted-foreground">
            Preencha o perfil BANT e dados comportamentais do lead.
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {isError && (
        <p className="text-sm text-destructive py-8 text-center">
          Erro ao carregar dados da reunião.
        </p>
      )}

      {data && (
        <ReuniaoFeedbackForm
          data={data}
          onSaved={() => router.push("/reuniao-realizada")}
        />
      )}
    </div>
  );
}
