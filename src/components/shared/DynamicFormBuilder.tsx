import { useState, useEffect, useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useEtapaDados,
  useSaveEtapaDados,
  type EtapaDadosCampo,
  type FormularioCampo,
  type MultiGroupRegistro,
} from "@/hooks/useStatusFormulario";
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

type FieldState = "filled" | "missing" | "optional";
type SingleValues = Record<string, string>;
type GroupValues = Record<string, MultiGroupRegistro[]>; // key = group code (__group_xxx__)

export function DynamicFormBuilder({ entidadeTipo, statusId, entityId, onSaved, renderMode = "inline" }: Props) {
  const { data: campos, isLoading } = useEtapaDados(entidadeTipo, entityId, statusId);
  const saveMutation = useSaveEtapaDados(entidadeTipo, entityId);
  const [singleValues, setSingleValues] = useState<SingleValues>({});
  const [groupValues, setGroupValues] = useState<GroupValues>({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (campos && !initialized) {
      const single: SingleValues = {};
      const groups: GroupValues = {};
      campos.forEach((c) => {
        if (c.cardinalidade === "multi_group") {
          groups[c.code] = (c.registros ?? []).map((r) => ({
            id: r.id,
            valores: { ...(r.valores ?? {}) } as Record<string, string | null>,
          }));
        } else {
          single[c.code] = c.valor ?? "";
        }
      });
      setSingleValues(single);
      setGroupValues(groups);
      setInitialized(true);
    }
  }, [campos, initialized]);

  useEffect(() => {
    setInitialized(false);
  }, [statusId, entityId]);

  // Group simple (non-multi_group) fields by entidade_origem for the section headers
  const groupedSingleCampos = useMemo(() => {
    const groups = new Map<string, EtapaDadosCampo[]>();
    (campos ?? [])
      .filter((c) => c.cardinalidade !== "multi_group")
      .forEach((campo) => {
        const key = campo.entidade_origem ?? entidadeTipo;
        const current = groups.get(key) ?? [];
        current.push(campo);
        groups.set(key, current);
      });
    return Array.from(groups.entries());
  }, [campos, entidadeTipo]);

  const multiGroups = useMemo(
    () => (campos ?? []).filter((c) => c.cardinalidade === "multi_group"),
    [campos],
  );

  const setSingle = (code: string, val: string) =>
    setSingleValues((prev) => ({ ...prev, [code]: val }));

  const updateGroupField = (groupCode: string, idx: number, fieldCode: string, val: string) =>
    setGroupValues((prev) => {
      const arr = [...(prev[groupCode] ?? [])];
      const reg = arr[idx];
      if (!reg) return prev;
      arr[idx] = { ...reg, valores: { ...(reg.valores ?? {}), [fieldCode]: val } };
      return { ...prev, [groupCode]: arr };
    });

  const addGroupRecord = (groupCode: string) =>
    setGroupValues((prev) => ({
      ...prev,
      [groupCode]: [...(prev[groupCode] ?? []), { id: null, valores: {} }],
    }));

  const removeGroupRecord = (groupCode: string, idx: number) =>
    setGroupValues((prev) => {
      const arr = [...(prev[groupCode] ?? [])];
      arr.splice(idx, 1);
      return { ...prev, [groupCode]: arr };
    });

  const handleSave = () => {
    if (!campos) return;
    const missing: string[] = [];
    const payload: Record<string, unknown> = {};

    campos.forEach((c) => {
      if (c.cardinalidade === "multi_group") {
        const registros = groupValues[c.code] ?? [];
        const minCount = c.min_count ?? 0;
        const requiredFields = (c.campos ?? []).filter((f) => f.obrigatorio);

        if (minCount > 0 && registros.length < minCount) {
          missing.push(`${ENTITY_LABELS[c.entidade_origem ?? ""] ?? c.entidade_origem}: pelo menos ${minCount} registro(s)`);
        }
        registros.forEach((r, idx) => {
          requiredFields.forEach((f) => {
            const v = (r.valores?.[f.code] ?? "").toString().trim();
            if (!v) {
              missing.push(`${ENTITY_LABELS[c.entidade_origem ?? ""] ?? c.entidade_origem} ${idx + 1}: ${f.label}`);
            }
          });
        });

        payload[c.code] = registros.map((r) => ({
          id: r.id ?? null,
          valores: r.valores ?? {},
        }));
      } else {
        const v = singleValues[c.code] ?? "";
        if (c.obrigatorio && !v.toString().trim()) {
          missing.push(`${ENTITY_LABELS[c.entidade_origem ?? entidadeTipo] ?? c.entidade_origem}: ${c.label}`);
        }
        payload[c.code] = v;
      }
    });

    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.join(", ")}`);
      return;
    }

    saveMutation.mutate(payload, { onSuccess: () => onSaved?.() });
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
        {/* Single-value fields grouped by origem */}
        {groupedSingleCampos.map(([origem, camposGrupo]) => (
          <div key={origem} className="space-y-3">
            {(groupedSingleCampos.length > 1 || multiGroups.length > 0) && (
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                {ENTITY_LABELS[origem] ?? origem}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {camposGrupo.map((campo) => {
                const v = singleValues[campo.code] ?? "";
                const state = computeFieldState(v, campo.obrigatorio);
                return (
                  <FieldRenderer
                    key={`${origem}-${campo.code}`}
                    campo={campo}
                    value={v}
                    onChange={(val) => setSingle(campo.code, val)}
                    state={state}
                  />
                );
              })}
            </div>
          </div>
        ))}

        {/* Multi-group sections (one per child entity, e.g. pagamento) */}
        {multiGroups.map((grupo) => (
          <MultiGroupSection
            key={grupo.code}
            grupo={grupo}
            registros={groupValues[grupo.code] ?? []}
            onUpdateField={(idx, fieldCode, val) => updateGroupField(grupo.code, idx, fieldCode, val)}
            onAdd={() => addGroupRecord(grupo.code)}
            onRemove={(idx) => removeGroupRecord(grupo.code, idx)}
          />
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

/* ------------ Multi-group section ------------- */

function MultiGroupSection({
  grupo,
  registros,
  onUpdateField,
  onAdd,
  onRemove,
}: {
  grupo: EtapaDadosCampo;
  registros: MultiGroupRegistro[];
  onUpdateField: (idx: number, fieldCode: string, val: string) => void;
  onAdd: () => void;
  onRemove: (idx: number) => void;
}) {
  const origemLabel = ENTITY_LABELS[grupo.entidade_origem ?? ""] ?? grupo.entidade_origem ?? "Registro";
  const minCount = grupo.min_count ?? 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {origemLabel}s
          {minCount > 0 && (
            <span className="ml-2 text-destructive normal-case font-normal">
              (mínimo {minCount})
            </span>
          )}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onAdd} className="h-7 px-2 text-xs">
          <Plus className="w-3 h-3 mr-1" /> Adicionar {origemLabel.toLowerCase()}
        </Button>
      </div>

      {registros.length === 0 ? (
        <p className="text-xs text-muted-foreground italic border rounded-md p-3 bg-muted/20">
          Nenhum {origemLabel.toLowerCase()} cadastrado.
          {minCount > 0 ? " Adicione ao menos um para avançar." : ""}
        </p>
      ) : (
        <div className="space-y-3">
          {registros.map((reg, idx) => (
            <div key={reg.id ?? `new-${idx}`} className="border rounded-md p-3 bg-muted/10 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium">
                  {origemLabel} {idx + 1}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(idx)}
                  className="h-7 w-7 text-destructive"
                  aria-label="Remover"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(grupo.campos ?? []).map((campo) => {
                  const v = (reg.valores?.[campo.code] ?? "") as string;
                  const state = computeFieldState(v, !!campo.obrigatorio);
                  return (
                    <FieldRenderer
                      key={`${reg.id ?? "new"}-${idx}-${campo.code}`}
                      campo={{ ...(campo as EtapaDadosCampo), valor: v, cardinalidade: "single" }}
                      value={v ?? ""}
                      onChange={(val) => onUpdateField(idx, campo.code, val)}
                      state={state}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------ Single field renderer ------------- */

function computeFieldState(value: string | null | undefined, required: boolean): FieldState {
  const hasValue = !!(value ?? "").toString().trim();
  if (hasValue) return "filled";
  if (required) return "missing";
  return "optional";
}

function stateBorder(state: FieldState): string {
  if (state === "filled") return "border-yellow-500/60 focus-visible:ring-yellow-500/40";
  if (state === "missing") return "border-destructive focus-visible:ring-destructive/40";
  return "";
}

function FieldRenderer({
  campo,
  value,
  onChange,
  state,
}: {
  campo: EtapaDadosCampo | FormularioCampo;
  value: string;
  onChange: (v: string) => void;
  state: FieldState;
}) {
  const obrigatorio = (campo as FormularioCampo).obrigatorio;
  const label = (
    <Label className="text-xs text-muted-foreground">
      {campo.label}
      {obrigatorio && <span className="text-destructive ml-0.5">*</span>}
    </Label>
  );

  const control = (campo.ui_control as string | null) ?? mapDadoTipoToControl(campo.dado_tipo);
  const borderCls = stateBorder(state);

  switch (control) {
    case "boolean":
      return (
        <div
          className={cn(
            "flex items-center justify-between gap-2 col-span-1 rounded-md border px-3 py-2 h-9",
            borderCls,
          )}
        >
          {label}
          <Switch checked={value === "true"} onCheckedChange={(v) => onChange(v ? "true" : "false")} />
        </div>
      );

    case "select_static":
      return (
        <div className="space-y-1.5">
          {label}
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger className={cn("h-9", borderCls)}>
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {((campo as EtapaDadosCampo).opcoes ?? []).map((op) => (
                <SelectItem key={op.valor} value={op.valor}>
                  {op.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case "select_lookup":
      return (
        <LookupSelectField
          campo={campo as EtapaDadosCampo}
          value={value}
          onChange={onChange}
          label={label}
          borderCls={borderCls}
        />
      );

    case "number":
      return (
        <div className="space-y-1.5">
          {label}
          <Input
            type="number"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={cn("h-9", borderCls)}
          />
        </div>
      );

    case "date":
      return (
        <div className="space-y-1.5">
          {label}
          <Input
            type="date"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={cn("h-9", borderCls)}
          />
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
            className={cn("h-9", borderCls)}
          />
        </div>
      );

    case "textarea":
      return (
        <div className="space-y-1.5 col-span-full">
          {label}
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={3}
            className={cn(borderCls)}
          />
        </div>
      );

    default:
      return (
        <div className="space-y-1.5">
          {label}
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={cn("h-9", borderCls)}
          />
        </div>
      );
  }
}

function LookupSelectField({
  campo,
  value,
  onChange,
  label,
  borderCls,
}: {
  campo: EtapaDadosCampo;
  value: string;
  onChange: (v: string) => void;
  label: React.ReactNode;
  borderCls: string;
}) {
  const { data: opts, isLoading } = useLookupOptions(campo.entidade_atributo_id);
  return (
    <div className="space-y-1.5">
      {label}
      <Select value={value} onValueChange={onChange} disabled={isLoading}>
        <SelectTrigger className={cn("h-9", borderCls)}>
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
  const m = v.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}` : v;
}
