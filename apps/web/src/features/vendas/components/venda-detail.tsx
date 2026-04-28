"use client";

import { DollarSign, Calendar, User, Users, Hash, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { formatDate } from "@/shared/lib/date";
import type { VendaDetail } from "@sales-hub/contracts";

// ─── Field helper ──────────────────────────────────────────────────────────

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value ?? "—"}</p>
    </div>
  );
}

function formatValor(valor: string | null): string {
  if (!valor) return "—";
  const num = parseFloat(valor);
  if (isNaN(num)) return valor;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

// ─── Main component ────────────────────────────────────────────────────────

interface Props {
  venda: VendaDetail;
}

export function VendaDetailView({ venda }: Props) {
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">
              {venda.leadNome ?? "Lead sem nome"}
            </h1>
            {venda.leadNumber && (
              <span className="flex items-center gap-0.5 text-sm text-muted-foreground font-mono">
                <Hash className="h-3.5 w-3.5" />
                {venda.leadNumber}
              </span>
            )}
          </div>
          {venda.leadEmpresa && (
            <p className="text-sm text-muted-foreground">{venda.leadEmpresa}</p>
          )}
        </div>

        {/* Valor em destaque */}
        <div className="shrink-0 text-right">
          <p className="text-xs text-muted-foreground mb-0.5">Valor</p>
          <p className="text-2xl font-bold text-emerald-400">
            {formatValor(venda.valor)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Coluna principal (2/3) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Dados da Venda */}
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" />
                Dados da Venda
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Field
                  label="Data de fechamento"
                  value={
                    venda.dataWon ? (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        {formatDate(venda.dataWon)}
                      </span>
                    ) : null
                  }
                />
                <Field label="Valor" value={formatValor(venda.valor)} />
                {venda.produto && (
                  <Field
                    label="Produto"
                    value={
                      <span className="flex items-center gap-1">
                        <Package className="h-3.5 w-3.5 text-muted-foreground" />
                        {venda.produto}
                      </span>
                    }
                  />
                )}
                {venda.sinal != null && (
                  <Field
                    label="Sinal"
                    value={venda.sinal ? "Sim" : "Não"}
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Coluna lateral (1/3) */}
        <div className="space-y-6">

          {/* Lead */}
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Lead
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Nome" value={venda.leadNome} />
              <Field label="Empresa" value={venda.leadEmpresa} />
              {venda.leadNumber && (
                <Field label="Número" value={`#${venda.leadNumber}`} />
              )}
            </CardContent>
          </Card>

          {/* Responsáveis */}
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Responsáveis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Closer" value={venda.closerNome} />
              <Field label="SDR" value={venda.sdrNome} />
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
