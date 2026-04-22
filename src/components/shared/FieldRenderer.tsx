import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ExternalLink, Pencil, Check, X, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLookupOptions } from "@/hooks/useLookupOptions";
import { usePermissoes } from "@/hooks/usePermissoes";
import { FileUploadField, type FileUploadRenderConfig } from "./FileUploadField";
import type { EtapaDadosCampo, FormularioCampo } from "@/hooks/useStatusFormulario";
import { resolveFieldRules } from "./fieldRuleUtils";

export type FieldState = "filled" | "missing" | "optional" | "readonly";

export function computeFieldState(
  value: string | null | undefined,
  required: boolean,
  editable = true,
  forceMissingReadonly = false,
): FieldState {
  if (forceMissingReadonly) return "missing";
  if (!editable) return "readonly";
  const hasValue = !!(value ?? "").toString().trim();
  if (hasValue) return "filled";
  if (required) return "missing";
  return "optional";
}

function stateBorder(state: FieldState): string {
  if (state === "filled") return "border-yellow-500/60 focus-visible:ring-yellow-500/40";
  if (state === "missing") return "border-destructive focus-visible:ring-destructive/40";
  if (state === "readonly") return "border-muted bg-muted/30";
  return "";
}

interface Props {
  campo: EtapaDadosCampo | FormularioCampo;
  value: string;
  onChange: (v: string) => void;
  state?: FieldState;
  uploadContext?: Record<string, string | number | null | undefined>;
}

export function FieldRenderer({ campo, value, onChange, state, uploadContext }: Props) {
  const { hasPermission, isAdmin } = usePermissoes();
  const obrigatorio = (campo as FormularioCampo).obrigatorio;
  const renderCfg = ((campo as FormularioCampo).render_config ?? {}) as Record<string, unknown>;
  const displayMode = (renderCfg.display_mode as string | undefined) ?? "form";

  const rules = resolveFieldRules(campo, {
    value,
    permissionContext: { isAdmin, hasPermission },
  });

  if (!rules.shouldRender) return null;

  const computedState =
    state ?? computeFieldState(value, rules.required, rules.canEdit, rules.showRestrictedMissing);
  const borderCls = stateBorder(computedState);
  const disabled = !rules.canEdit;
  const labelTone = computedState === "missing" ? "text-destructive" : "text-muted-foreground";

  const label = (
    <Label className={cn("text-xs", labelTone)}>
      {campo.label}
      {obrigatorio && <span className="text-destructive ml-0.5">*</span>}
    </Label>
  );

  const control = (campo.ui_control as string | null) ?? mapDadoTipoToControl(campo.dado_tipo);

  // Read-only display mode
  if (disabled) {
    // readonly_link gets its own renderer (label + copy button), not boxed input
    if (control === "readonly_link") {
      return (
        <ReadOnlyLinkField
          value={value}
          label={label}
          placeholder={(renderCfg.placeholder as string) ?? "—"}
        />
      );
    }
    return (
      <div className="space-y-1.5">
        {label}
        <div className={cn("flex items-center h-9 px-3 rounded-md border text-sm", borderCls)}>
          <ReadOnlyValue
            control={control}
            value={rules.showRestrictedMissing ? "" : value}
            campo={campo as EtapaDadosCampo}
            emptyLabel={rules.helperText}
          />
        </div>
        {rules.helperText && <p className="text-[11px] text-destructive">{rules.helperText}</p>}
      </div>
    );
  }

  // Inline-edit display mode: shows value + pencil; opens input on click
  if (displayMode === "inline_edit" && control !== "file_upload" && control !== "boolean") {
    return (
      <InlineEditField
        campo={campo}
        value={value}
        onChange={onChange}
        control={control}
        label={label}
        borderCls={borderCls}
        renderCfg={renderCfg}
      />
    );
  }

  switch (control) {
    case "file_upload":
      return (
        <FileUploadField
          value={value}
          onChange={onChange}
          renderConfig={renderCfg as FileUploadRenderConfig}
          context={uploadContext}
          label={label}
          borderCls={borderCls}
          disabled={disabled}
          buttonLabel={(renderCfg.button_label as string) ?? "Anexar arquivo"}
        />
      );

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
              <SelectValue placeholder={(renderCfg.placeholder as string) ?? "Selecione"} />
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
            placeholder={renderCfg.placeholder as string}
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
            placeholder={renderCfg.placeholder as string}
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
            placeholder={renderCfg.placeholder as string}
            className={cn("h-9", borderCls)}
          />
        </div>
      );
  }
}

function ReadOnlyValue({
  control,
  value,
  campo,
  emptyLabel,
}: {
  control: string;
  value: string;
  campo: EtapaDadosCampo;
  emptyLabel?: string;
}) {
  if (!value) return <span className="text-muted-foreground italic text-xs">{emptyLabel ?? "—"}</span>;
  if (control === "file_upload") {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-1 text-primary hover:underline text-xs truncate"
      >
        <ExternalLink className="w-3 h-3" /> Ver arquivo
      </a>
    );
  }
  if (control === "boolean") {
    return <span>{value === "true" ? "Sim" : "Não"}</span>;
  }
  if (control === "select_static") {
    const op = (campo.opcoes ?? []).find((o) => o.valor === value);
    return <span>{op?.label ?? value}</span>;
  }
  if (control === "select_lookup") {
    return <LookupReadOnlyValue campo={campo} value={value} />;
  }
  return <span className="truncate">{value}</span>;
}

function LookupReadOnlyValue({ campo, value }: { campo: EtapaDadosCampo; value: string }) {
  const { data: opts, isLoading } = useLookupOptions(campo.entidade_atributo_id, true, value);
  if (isLoading) return <span className="text-muted-foreground italic text-xs">…</span>;
  const label = (opts ?? []).find((o) => o.valor === value)?.label;
  return <span className="truncate">{label ?? value}</span>;
}

function ReadOnlyLinkField({
  value,
  label,
  placeholder,
}: {
  value: string;
  label: React.ReactNode;
  placeholder: string;
}) {
  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Link copiado!");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };
  return (
    <div className="space-y-1.5">
      {label}
      <div className="flex items-center gap-2 h-9 px-3 rounded-md border bg-muted/30 text-sm">
        {value ? (
          <>
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="flex-1 truncate text-primary hover:underline text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              {value}
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Copiar link"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <span className="text-muted-foreground italic text-xs flex-1">{placeholder}</span>
        )}
      </div>
    </div>
  );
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
  const { data: opts, isLoading } = useLookupOptions(campo.entidade_atributo_id, true, value);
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

export function mapDadoTipoToControl(dadoTipo: string): string {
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

function formatDisplay(
  control: string,
  value: string,
  campo: EtapaDadosCampo | FormularioCampo,
  lookupLabel?: string | null,
): string {
  if (!value) return "—";
  if (control === "select_lookup") {
    return lookupLabel ?? value;
  }
  if (control === "select_static") {
    const op = ((campo as EtapaDadosCampo).opcoes ?? []).find((o) => o.valor === value);
    return op?.label ?? value;
  }
  if (control === "number") {
    const n = Number(value);
    if (!isNaN(n) && campo.code.includes("valor")) {
      return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
    }
    return value;
  }
  if (control === "date") {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : value;
  }
  if (control === "datetime") {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}` : value;
  }
  return value;
}

function InlineEditField({
  campo,
  value,
  onChange,
  control,
  label,
  borderCls,
  renderCfg,
}: {
  campo: EtapaDadosCampo | FormularioCampo;
  value: string;
  onChange: (v: string) => void;
  control: string;
  label: React.ReactNode;
  borderCls: string;
  renderCfg: Record<string, unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  // Resolve lookup label so we display the name, not the ID
  const isLookup = control === "select_lookup";
  const { data: lookupOpts } = useLookupOptions(
    isLookup ? (campo as EtapaDadosCampo).entidade_atributo_id : null,
    isLookup,
    isLookup ? value : null,
  );
  const lookupLabel = isLookup
    ? (lookupOpts ?? []).find((o) => o.valor === value)?.label ?? null
    : null;

  const start = () => {
    setDraft(value);
    setEditing(true);
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };
  const save = () => {
    onChange(draft);
    setEditing(false);
  };

  if (!editing) {
    return (
      <div className="space-y-1">
        {label}
        <div className="group flex items-center gap-2 max-w-full">
          <span
            className={cn(
              "text-sm truncate",
              !value && "text-muted-foreground italic text-xs",
              borderCls.includes("border-destructive") && !value && "text-destructive not-italic",
            )}
          >
            {formatDisplay(control, value, campo, lookupLabel)}
          </span>
          <button
            type="button"
            onClick={start}
            className="text-yellow-500 hover:text-yellow-400 transition-opacity opacity-0 group-hover:opacity-100 shrink-0"
            aria-label="Editar"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  let input: React.ReactNode;
  if (control === "select_static") {
    input = (
      <Select value={draft} onValueChange={setDraft}>
        <SelectTrigger className={cn("h-9", borderCls)}>
          <SelectValue placeholder={(renderCfg.placeholder as string) ?? "Selecione"} />
        </SelectTrigger>
        <SelectContent>
          {((campo as EtapaDadosCampo).opcoes ?? []).map((op) => (
            <SelectItem key={op.valor} value={op.valor}>
              {op.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  } else if (control === "select_lookup") {
    input = (
      <LookupSelectField
        campo={campo as EtapaDadosCampo}
        value={draft}
        onChange={setDraft}
        label={null}
        borderCls={borderCls}
      />
    );
  } else if (control === "textarea") {
    input = (
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        autoFocus
        className={cn(borderCls)}
      />
    );
  } else {
    const inputType =
      control === "number"
        ? "number"
        : control === "date"
          ? "date"
          : control === "datetime"
            ? "datetime-local"
            : "text";
    input = (
      <Input
        type={inputType}
        value={control === "datetime" ? toDatetimeLocal(draft) : draft}
        onChange={(e) => setDraft(e.target.value)}
        autoFocus
        className={cn("h-9", borderCls)}
      />
    );
  }

  return (
    <div className="space-y-1.5">
      {label}
      <div className="flex items-center gap-1">
        <div className="flex-1 min-w-0">{input}</div>
        <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-emerald-600" onClick={save} aria-label="Salvar">
          <Check className="w-4 h-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" onClick={cancel} aria-label="Cancelar">
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
