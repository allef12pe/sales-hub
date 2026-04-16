import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useEtapaDados, useSaveEtapaDados, type EtapaDadosCampo } from "@/hooks/useStatusFormulario";
import { toast } from "sonner";

interface Props {
  entidadeTipo: "won" | "lead" | "reuniao";
  statusId: number;
  entityId: number;
  onSaved?: () => void;
  renderMode?: "inline" | "card";
}

const ENTITY_LABELS: Record<string, string> = {
  won: "Venda",
  lead: "Lead",
  reuniao: "Reunião",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
};

export function DynamicFormBuilder({ entidadeTipo, statusId, entityId, onSaved, renderMode = "inline" }: Props) {
  const { data: campos, isLoading } = useEtapaDados(entidadeTipo, entityId, statusId);
  const saveMutation = useSaveEtapaDados(entidadeTipo, entityId);
  const [values, setValues] = useState<Record<string, string>>({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (campos && campos.length > 0 && !initialized) {
      const initial: Record<string, string> = {};
      campos.forEach((c) => {
        initial[c.code] = c.valor ?? "";
      });
      setValues(initial);
      setInitialized(true);
    }
  }, [campos, initialized]);

  useEffect(() => {
    setInitialized(false);
  }, [statusId]);

  const groupedCampos = useMemo(() => {
    const groups = new Map<string, EtapaDadosCampo[]>();
    (campos ?? []).forEach((campo) => {
      const key = campo.entidade_origem ?? entidadeTipo;
      const current = groups.get(key) ?? [];
      current.push(campo);
      groups.set(key, current);
    });
    return Array.from(groups.entries());
  }, [campos, entidadeTipo]);

  const setValue = (code: string, val: string) => {
    setValues((prev) => ({ ...prev, [code]: val }));
  };

  const handleSave = () => {
    if (!campos) return;
    const missing = campos.filter((c) => c.obrigatorio && !values[c.code]?.trim());
    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.map((c) => `${ENTITY_LABELS[c.entidade_origem ?? entidadeTipo] ?? c.entidade_origem}: ${c.label}`).join(", ")}`);
      return;
    }
    saveMutation.mutate(values, { onSuccess: () => onSaved?.() });
  };

  if (isLoading) {
    return (
      <div className="space-y-4 py-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-3/4" />
      </div>
    );
  }

  if (!campos || campos.length === 0) {
    return (
      <div className="text-sm text-muted-foreground italic py-8 text-center">
        Nenhum campo configurado para esta etapa.
      </div>
    );
  }

  const containerClass = renderMode === "card" ? "border rounded-lg p-4 space-y-4" : "space-y-4";

  return (
    <div className={containerClass}>
      <div className="space-y-5">
        {groupedCampos.map(([origem, camposGrupo]) => (
          <div key={origem} className="space-y-3">
            {groupedCampos.length > 1 && (
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {ENTITY_LABELS[origem] ?? origem}
                </p>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {camposGrupo.map((campo) => (
                <FieldRenderer
                  key={`${origem}-${campo.code}`}
                  campo={campo}
                  value={values[campo.code] ?? ""}
                  onChange={(v) => setValue(campo.code, v)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} disabled={saveMutation.isPending} size="sm">
          {saveMutation.isPending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </div>
  );
}

function FieldRenderer({
  campo,
  value,
  onChange,
}: {
  campo: EtapaDadosCampo;
  value: string;
  onChange: (v: string) => void;
}) {
  const label = (
    <Label className="text-xs text-muted-foreground">
      {campo.label}
      {campo.obrigatorio && <span className="text-destructive ml-0.5">*</span>}
    </Label>
  );

  switch (campo.dado_tipo) {
    case "boolean":
      return (
        <div className="flex items-center justify-between gap-2 col-span-1">
          {label}
          <Switch checked={value === "true"} onCheckedChange={(v) => onChange(v ? "true" : "false")} />
        </div>
      );

    case "enum":
      return (
        <div className="space-y-1.5">
          {label}
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {(campo.opcoes ?? []).map((op) => (
                <SelectItem key={op.valor} value={op.valor}>
                  {op.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case "numeric":
    case "integer":
    case "bigint":
      return (
        <div className="space-y-1.5">
          {label}
          <Input type="number" value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
        </div>
      );

    case "date":
      return (
        <div className="space-y-1.5">
          {label}
          <Input type="date" value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
        </div>
      );

    case "timestamptz":
    case "timestamp":
      return (
        <div className="space-y-1.5">
          {label}
          <Input type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
        </div>
      );

    case "textarea":
      return (
        <div className="space-y-1.5 col-span-full">
          {label}
          <Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} />
        </div>
      );

    default:
      return (
        <div className="space-y-1.5">
          {label}
          <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
        </div>
      );
  }
}
