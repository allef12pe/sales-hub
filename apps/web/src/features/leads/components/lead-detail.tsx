import { type LeadDetail } from "@sales-hub/contracts";
import { Badge } from "@/shared/ui/badge";
import { formatDate } from "@/shared/lib/date";

interface DetailFieldProps {
  label: string;
  value?: string | null;
}

function DetailField({ label, value }: DetailFieldProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {label}
      </p>
      <p className="text-sm">{value ?? "—"}</p>
    </div>
  );
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

function Section({ title, children }: SectionProps) {
  return (
    <div className="rounded-lg border bg-card p-6 space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-5">
        {children}
      </div>
    </div>
  );
}

interface LeadDetailViewProps {
  lead: LeadDetail;
}

export function LeadDetailView({ lead }: LeadDetailViewProps) {
  return (
    <div className="space-y-4">

      {/* Cabeçalho do lead */}
      <div className="rounded-lg border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-mono text-muted-foreground">
                #{lead.leadNumber ?? "—"}
              </span>
              {lead.status && (
                <Badge variant="secondary">{lead.status.status}</Badge>
              )}
              {lead.etapa && (
                <Badge variant="outline">{lead.etapa.nome}</Badge>
              )}
            </div>
            <h1 className="text-2xl font-semibold">{lead.nome ?? "Lead sem nome"}</h1>
            {lead.empresa && (
              <p className="text-muted-foreground mt-0.5">{lead.empresa}</p>
            )}
          </div>

          {lead.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 justify-end">
              {lead.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dados de contato */}
      <Section title="Contato">
        <DetailField label="E-mail" value={lead.email} />
        <DetailField label="Telefone" value={lead.telefone} />
        <DetailField label="Empresa" value={lead.empresa} />
        <DetailField label="Faturamento" value={lead.faturamento} />
        <DetailField
          label="Possui R$ 100k+"
          value={
            lead.possui100k === true
              ? "Sim"
              : lead.possui100k === false
              ? "Não"
              : undefined
          }
        />
      </Section>

      {/* Origem */}
      <Section title="Origem">
        <DetailField label="Source" value={lead.source} />
        <DetailField label="Source Tag" value={lead.sourceTag} />
        <DetailField label="Campanha" value={lead.campaign} />
        <DetailField label="Página" value={lead.pagina} />
      </Section>

      {/* Responsáveis */}
      <Section title="Responsáveis">
        <DetailField label="SDR" value={lead.sdrName} />
      </Section>

      {/* Datas */}
      <Section title="Datas">
        <DetailField
          label="Criado em"
          value={lead.createdAt ? formatDate(lead.createdAt) : undefined}
        />
        <DetailField
          label="Atualizado em"
          value={lead.updatedAt ? formatDate(lead.updatedAt) : undefined}
        />
      </Section>

    </div>
  );
}
