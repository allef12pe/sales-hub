"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLead } from "@/features/leads/hooks/use-lead";
import { LeadDetailView } from "@/features/leads/components/lead-detail";
import { LeadDetailSkeleton } from "@/features/leads/components/lead-detail-skeleton";
import { Button } from "@/shared/ui/button";

interface LeadPageProps {
  params: Promise<{ leadNumber: string }>;
}

export default function LeadPage({ params }: LeadPageProps) {
  const { leadNumber } = use(params);
  const { data: lead, isLoading, isError } = useLead(leadNumber);

  return (
    <div className="max-w-screen-lg mx-auto px-4 py-8 space-y-6">

      {/* Navegação de volta */}
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/leads">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Leads
        </Link>
      </Button>

      {isLoading ? (
        <LeadDetailSkeleton />
      ) : isError ? (
        <div className="rounded-lg border bg-card p-12 text-center space-y-2">
          <p className="font-medium">Lead não encontrado</p>
          <p className="text-sm text-muted-foreground">
            O lead #{leadNumber} não existe ou foi removido.
          </p>
        </div>
      ) : lead ? (
        <LeadDetailView lead={lead} />
      ) : null}

    </div>
  );
}
