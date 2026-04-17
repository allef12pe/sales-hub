import { useState, useEffect, useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useEtapaDados, useSaveEtapaDados, type EtapaDadosCampo, type EtapaDadosRow } from "@/hooks/useStatusFormulario";
import { useLookupOptions } from "@/hooks/useLookupOptions";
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
  contrato: "Contrato",
};

type SingleValues = Record<string, string>;
type MultiRowDraft = { id?: number; valor: string };
type MultiValues = Record<string, MultiRowDraft[]>;

export function DynamicFormBuilder({ entidadeTipo, statusId, entityId, onSaved, renderMode = "inline" }: Props) {
  const { data: campos, isLoading } = useEtapaDados(entidadeTipo, entityId, statusId);
  const saveMutation = useSaveEtapaDados(entidadeTipo, entityId);
  const [singleValues, setSingleValues] = useState<SingleValues>({});
  const [multiValues, setMultiValues] = useState<MultiValues>({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (campos && !initialized) {
      const single: SingleValues = {};
      const multi: MultiValues = {};
      campos.forEach((c) => {
        if (c.cardinalidade === "multi") {
          multi[c.code] = (c.rows ?? []).map((r) => ({ id: r.id, valor: r.valor ?? "" }));
        } else {
          single[c.code] = c.valor ?? "";
        }
      });
      setSingleValues(single);
      setMultiValues(multi);
      setInitialized(true);
    }
  }, [campos, initialized]);

  useEffect(() => {
    setInitialized(false);
  }, [statusId, entityId]);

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

  const setSingle = (code: string, val: string) =>
    setSingleValues((prev) => ({ ...prev, [code]: val }));

  const updateMultiRow = (code: string, idx: number, valor: string) =>
    setMultiValues((prev) => {
      const rows = [...(prev[code] ?? [])];
      rows[idx] = { ...rows[idx], valor };
      return { ...prev, [code]: rows };
    });

  const addMultiRow = (code: string) =>
    setMultiValues((prev) => ({ ...prev, [code]: [...(prev[code] ?? []), { valor: "" }] }));

  const removeMultiRow = (code: string, idx: number) =>
    setMultiValues((prev) => {
      const rows = [...(prev[code] ?? [])];
      rows.splice(idx, 1);
      return { ...prev, [code]: rows };
    });

  const handleSave = () => {
    if (!campos) return;
    const missing: string[] = [];
    const payload: Record<string, unknown> = {};

    campos.forEach((c) => {
      if (c.cardinalidade === "multi") {
        const rows = multiValues[c.code] ?? [];
        if (c.obrigatorio) {
          const minCount = c.min_count ?? 1;
          if (rows.length < minCount || rows.some((r) => !r.valor.trim())) {
            missing.push(`${ENTITY_LABELS[c.entidade_origem ?? entidadeTipo] ?? c.entidade_origem}: ${c.label}`);
          }
        }
        payload[c.code] = rows;
      } else {
        const v = singleValues[c.code] ?? "";
        if (c.obrigatorio && !v.trim()) {
          missing.push(`${ENTITY_LABELS[c.entidade_origem ?? entidadeTipo] ?? c.entidade_origem}: ${c.label}`);
        }
        payload[c.code] = v;
      }
    });

    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.join(", ")}`);
      return;
    }

    saveMutation.mutate(payload as Record<string, string>, { onSuccess: () => onSaved?.() });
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
              {camposGrupo.map((campo) => {
                if (campo.cardinalidade === "multi") {
                  return (
                    <MultiRowField
                      key={`${origem}-${campo.code}`}
                      campo={campo}
                      rows={multiValues[campo.code] ?? []}
                      onChange={(idx, v) => updateMultiRow(campo.code, idx, v)}
                      onAdd={() => addMultiRow(campo.code)}
                      onRemove={(idx) => removeMultiRow(campo.code, idx)}
                    />
                  );
                }
                return (
                  <FieldRenderer
                    key={`${origem}-${campo.code}`}
                    campo={campo}
                    value={singleValues[campo.code] ?? ""}
                    onChange={(v) => setSingle(campo.code, v)}
                  />
                );
              })}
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

/* ------------ Single field renderer ------------- */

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

  // Prioridade: ui_control (novo metadata) > dado_tipo (fallback legado)
  const control = (campo.ui_control as string | null) ?? mapDadoTipoToControl(campo.dado_tipo);

  switch (control) {
    case "boolean":
      return (
        <div className="flex items-center justify-between gap-2 col-span-1">
          {label}
          <Switch checked={value === "true"} onCheckedChange={(v) => onChange(v ? "true" : "false")} />
        </div>
      );

    case "select_static":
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

    case "select_lookup":
      return <LookupSelectField campo={campo} value={value} onChange={onChange} label={label} />;

    case "number":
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

    case "datetime":
      return (
        <div className="space-y-1.5">
          {label}
          <Input
            type="datetime-local"
            value={toDatetimeLocal(value)}
            onChange={(e) => onChange(e.target.value)}
            className="h-9"
          />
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

function LookupSelectField({
  campo,
  value,
  onChange,
  label,
}: {
  campo: EtapaDadosCampo;
  value: string;
  onChange: (v: string) => void;
  label: React.ReactNode;
}) {
  const { data: opts, isLoading } = useLookupOptions(campo.entidade_atributo_id);
  return (
    <div className="space-y-1.5">
      {label}
      <Select value={value} onValueChange={onChange} disabled={isLoading}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder={isLoading ? "Carregando..." : "Selecione"} />
        </SelectTrigger>
        <SelectContent>
          {(opts ?? []).map((op) => (
            <SelectItem key={op.valor} value={op.valor}>
              {op.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/* ------------ Multi-row renderer ------------- */

function MultiRowField({
  campo,
  rows,
  onChange,
  onAdd,
  onRemove,
}: {
  campo: EtapaDadosCampo;
  rows: { id?: number; valor: string }[];
  onChange: (idx: number, v: string) => void;
  onAdd: () => void;
  onRemove: (idx: number) => void;
}) {
  return (
    <div className="space-y-2 col-span-full border rounded-md p-3 bg-muted/20">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-medium">
          {campo.label}
          {campo.obrigatorio && <span className="text-destructive ml-0.5">*</span>}
          <span className="text-muted-foreground ml-2 font-normal">
            ({rows.length} {rows.length === 1 ? "registro" : "registros"})
          </span>
        </Label>
        <Button type="button" variant="outline" size="sm" onClick={onAdd} className="h-7 px-2 text-xs">
          <Plus className="w-3 h-3 mr-1" /> Adicionar
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">Nenhum registro. Clique em Adicionar.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, idx) => (
            <div key={row.id ?? `new-${idx}`} className="flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground w-4">{idx + 1}.</span>
              <div className="flex-1">
                <SubFieldRenderer campo={campo} value={row.valor} onChange={(v) => onChange(idx, v)} />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onRemove(idx)}
                className="h-7 w-7 text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SubFieldRenderer({
  campo,
  value,
  onChange,
}: {
  campo: EtapaDadosCampo;
  value: string;
  onChange: (v: string) => void;
}) {
  const control = (campo.ui_control as string | null) ?? mapDadoTipoToControl(campo.dado_tipo);

  if (control === "boolean") {
    return (
      <div className="flex items-center gap-2">
        <Switch checked={value === "true"} onCheckedChange={(v) => onChange(v ? "true" : "false")} />
        <span className="text-xs text-muted-foreground">{value === "true" ? "Sim" : "Não"}</span>
      </div>
    );
  }
  if (control === "select_static") {
    return (
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Selecione" /></SelectTrigger>
        <SelectContent>
          {(campo.opcoes ?? []).map((op) => (
            <SelectItem key={op.valor} value={op.valor}>{op.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  if (control === "select_lookup") {
    return <SubLookupSelect campo={campo} value={value} onChange={onChange} />;
  }
  if (control === "number") {
    return <Input type="number" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 text-xs" />;
  }
  return <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-8 text-xs" />;
}

function SubLookupSelect({ campo, value, onChange }: { campo: EtapaDadosCampo; value: string; onChange: (v: string) => void }) {
  const { data: opts, isLoading } = useLookupOptions(campo.entidade_atributo_id);
  return (
    <Select value={value} onValueChange={onChange} disabled={isLoading}>
      <SelectTrigger className="h-8 text-xs">
        <SelectValue placeholder={isLoading ? "Carregando..." : "Selecione"} />
      </SelectTrigger>
      <SelectContent>
        {(opts ?? []).map((op) => (
          <SelectItem key={op.valor} value={op.valor}>{op.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ------------ Helpers ------------- */

function mapDadoTipoToControl(dadoTipo: string): string {
  switch (dadoTipo) {
    case "boolean":
      return "boolean";
    case "enum":
      return "select_static";
    case "numeric":
    case "integer":
    case "bigint":
      return "number";
    case "date":
      return "date";
    case "timestamptz":
    case "timestamp":
      return "datetime";
    case "textarea":
      return "textarea";
    default:
      return "text";
  }
}

function toDatetimeLocal(v: string): string {
  if (!v) return "";
  // accept ISO and trim seconds/timezone for the input
  const m = v.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}` : v;
}
