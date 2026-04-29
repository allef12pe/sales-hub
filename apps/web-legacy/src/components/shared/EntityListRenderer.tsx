import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FieldRenderer, computeFieldState } from "./FieldRenderer";
import { FileUploadField, type FileUploadRenderConfig } from "./FileUploadField";
import { resolveFieldRules, resolveMultiGroupActionRules, resolveMultiGroupRecordRules } from "./fieldRuleUtils";
import { usePermissoes } from "@/hooks/usePermissoes";
import type {
  EtapaDadosCampo,
  FormularioCampo,
  ListaConfig,
  ListaConfigBadge,
  ListaConfigCampoResumo,
  MultiGroupRegistro,
} from "@/hooks/useStatusFormulario";
import type { ResolvedDynamicFormGroupLayout } from "./dynamicFormLayout";
import { getActionFieldCode, resolveDynamicUiAction } from "./dynamicUiRuntime";
import { toRendererCampo } from "./dynamicFormBuilderUtils";

interface Props {
  grupo: EtapaDadosCampo;
  layout?: ResolvedDynamicFormGroupLayout;
  registros: MultiGroupRegistro[];
  onUpdateField: (idx: number, fieldCode: string, val: string) => void;
  onAdd: () => void;
  onRemove: (idx: number) => void;
  onOpenRecord?: (idx: number) => void;
  /** Pending files keyed by record index → field code (deferred upload). */
  pendingFiles?: Record<number, Record<string, File>>;
  /** Notify parent about a pending file change (deferred upload). */
  onPendingFileChange?: (idx: number, fieldCode: string, file: File | null) => void;
  entityId?: number | null;
}

export function EntityListRenderer({
  grupo,
  layout,
  registros,
  onUpdateField,
  onAdd,
  onRemove,
  onOpenRecord,
  pendingFiles,
  onPendingFileChange,
  entityId,
}: Props) {
  const { hasPermission, isAdmin } = usePermissoes();
  const config: ListaConfig = grupo.lista_config ?? {};
  const modo = layout?.mode ?? config.modo_render ?? "form_repeater";
  const labelSingular = layout?.labels.singular ?? config.label_singular ?? labelize(grupo.entidade_origem);
  const labelPlural = layout?.labels.plural ?? config.label_plural ?? `${labelSingular}s`;
  const minCount = grupo.min_count ?? 0;
  const acoes = layout?.card.actions ?? config.acoes ?? [];

  // The "add" action of a list may declare a `permissao` (e.g. `pagamento.criar`).
  // Respect it: when the user lacks that permission, the button is hidden.
  const addAcao = acoes.find((a) => a.tipo === "add");
  const hasAddPermission = !addAcao?.permissao || hasPermission(addAcao.permissao);
  const canAdd =
    hasAddPermission &&
    (layout?.interaction === "modal_create_edit"
      ? true
      : acoes.some((a) => a.tipo === "add") || modo === "form_repeater");
  const canDeleteFallback = modo === "form_repeater";
  const uploadAcao = acoes.find((a) => a.tipo === "upload") as
    | { tipo: string; campo?: string; label: string }
    | undefined;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {labelPlural}
          {minCount > 0 && (
            <span className="ml-2 text-destructive normal-case font-normal">
              (mínimo {minCount})
            </span>
          )}
        </p>
        {canAdd && layout?.interaction !== "visual_only" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
            className="h-7 px-2 text-xs"
          >
            <Plus className="w-3 h-3 mr-1" /> {findActionLabel(acoes, "add") ?? `Adicionar ${labelSingular.toLowerCase()}`}
          </Button>
        )}
      </div>

      {registros.length === 0 ? (
        <p className="text-xs text-muted-foreground italic border rounded-md p-3 bg-muted/20">
          Nenhum {labelSingular.toLowerCase()} cadastrado.
          {minCount > 0 ? " Adicione ao menos um para avançar." : ""}
        </p>
      ) : modo === "card_collection" ? (
        <div className="space-y-2">
          {registros.map((reg, idx) => {
            const recordRules = resolveMultiGroupRecordRules({ campos: grupo.campos, actions: acoes }, {
              valores: reg.valores ?? {},
              isNewRecord: reg.id == null,
              permissionContext: { isAdmin, hasPermission },
            });

            return (
              <CardCollectionItem
                key={reg.id ?? `new-${idx}`}
                reg={reg}
                idx={idx}
                grupo={grupo}
                layout={layout}
                labelSingular={labelSingular}
                canDelete={recordRules.canDelete || canDeleteFallback}
                uploadAcao={uploadAcao}
                blocks={layout?.blocks ?? []}
                entityId={entityId}
                onUpdateField={onUpdateField}
                onRemove={onRemove}
                onOpenRecord={onOpenRecord}
                pendingFile={
                  uploadAcao?.campo
                    ? pendingFiles?.[idx]?.[uploadAcao.campo] ?? null
                    : null
                }
                onPendingFileChange={onPendingFileChange}
                canUpload={
                  resolveMultiGroupActionRules(
                    { campos: grupo.campos, actions: acoes },
                    {
                      fieldCode: uploadAcao?.campo,
                      valores: reg.valores ?? {},
                      isNewRecord: reg.id == null,
                      permissionContext: { isAdmin, hasPermission },
                    },
                  ).canEdit
                }
                canOpen={recordRules.canOpen}
              />
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {registros.map((reg, idx) => {
            const recordRules = resolveMultiGroupRecordRules(
              { campos: grupo.campos, actions: acoes },
              {
                valores: reg.valores ?? {},
                isNewRecord: reg.id == null,
                permissionContext: { isAdmin, hasPermission },
              },
            );
            return (
              <div
                key={reg.id ?? `new-${idx}`}
                className="border rounded-md p-3 bg-muted/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium">
                    {labelSingular} {idx + 1}
                  </p>
                  {(recordRules.canDelete || canDeleteFallback) && (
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
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(grupo.campos ?? []).map((campo) => {
                    const v = (reg.valores?.[campo.code] ?? "") as string;
                    const rules = resolveFieldRules(campo, {
                      value: v,
                      isNewRecord: reg.id == null,
                      permissionContext: { isAdmin, hasPermission },
                    });
                    const state = computeFieldState(v, rules.required, rules.canEdit, rules.showRestrictedMissing);
                    return (
                      <FieldRenderer
                        key={`${reg.id ?? "new"}-${idx}-${campo.code}`}
                        campo={toRendererCampo(campo, v, { editable: rules.canEdit })}
                        value={v ?? ""}
                        onChange={(val) => onUpdateField(idx, campo.code, val)}
                        state={state}
                        uploadContext={{
                          entity_id: entityId ?? undefined,
                          record_id: reg.id ?? "new",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CardCollectionItem({
  reg,
  idx,
  grupo,
  layout,
  labelSingular,
  canDelete,
  uploadAcao,
  entityId,
  onUpdateField,
  onRemove,
  onOpenRecord,
  pendingFile,
  onPendingFileChange,
  canUpload,
  canOpen,
  blocks,
}: {
  reg: MultiGroupRegistro;
  idx: number;
  grupo: EtapaDadosCampo;
  layout?: ResolvedDynamicFormGroupLayout;
  labelSingular: string;
  canDelete: boolean;
  uploadAcao?: { tipo: string; campo?: string; label: string };
  entityId?: number | null;
  onUpdateField: (idx: number, fieldCode: string, val: string) => void;
  onRemove: (idx: number) => void;
  onOpenRecord?: (idx: number) => void;
  pendingFile?: File | null;
  onPendingFileChange?: (idx: number, fieldCode: string, file: File | null) => void;
  canUpload: boolean;
  canOpen: boolean;
  blocks: import("@/hooks/useStatusFormulario").DynamicUiBlock[];
}) {
  const camposResumo = layout?.card.summary ?? [];
  const camposMap = new Map((grupo.campos ?? []).map((c) => [c.code, c]));
  const valores = reg.valores ?? {};
  const badges = (layout?.card.badges ?? []).filter((b) => String(valores[b.campo] ?? "") === String(b.valor));

  const uploadActionFromBlocks = findUploadButtonBlock(blocks);
  const uploadFieldCode = uploadAcao?.campo ?? (uploadActionFromBlocks && uploadActionFromBlocks.type === "button" ? getActionFieldCode(uploadActionFromBlocks.action.type) : undefined);
  const uploadCampo = uploadFieldCode ? camposMap.get(uploadFieldCode) : undefined;
  const uploadValue = uploadFieldCode ? (valores[uploadFieldCode] ?? "") as string : "";
  const uploadCfg = (uploadCampo?.render_config ?? {}) as FileUploadRenderConfig;
  const uploadResolved = uploadActionFromBlocks
    ? resolveDynamicUiAction(uploadActionFromBlocks.action, grupo.campos ?? [], valores, { isNewRecord: reg.id == null })
    : null;

  const handleCardClick = () => {
    if (onOpenRecord) onOpenRecord(idx);
  };
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      className={cn(
        "border rounded-md p-3 bg-muted/10 hover:bg-muted/20 transition-colors",
        layout?.style.variant === "inline" && "py-2",
        layout?.style.variant === "compact" && "px-2 py-2",
        onOpenRecord && canOpen && "cursor-pointer",
      )}
      onClick={onOpenRecord && canOpen ? handleCardClick : undefined}
      role={onOpenRecord && canOpen ? "button" : undefined}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {camposResumo.map((item, i) => {
              const code = typeof item === "string" ? item : item.campo;
              const campo = camposMap.get(code);
              const raw = valores[code];
              const display = formatResumo(campo, raw as string | null, item);
              if (!display) return null;
              return (
                <span key={code} className="text-sm">
                  {i > 0 && <span className="text-muted-foreground mx-1">·</span>}
                  <span className={cn(i === 0 && "font-medium")}>{display}</span>
                </span>
              );
            })}
            {camposResumo.length === 0 && (
              <span className="text-sm font-medium">
                {labelSingular} {idx + 1}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0" onClick={stop}>
          {badges.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {badges.map((b) => (
                <BadgeChip key={b.label} badge={b} />
              ))}
            </div>
          )}
          {uploadCampo && (uploadResolved?.canRender ?? canUpload) && (
            <div onClick={stop}>
              <FileUploadField
                value={uploadValue}
                onChange={(v) => uploadFieldCode && onUpdateField(idx, uploadFieldCode, v)}
                mode="deferred"
                pendingFile={pendingFile ?? null}
                onFileSelected={(file) =>
                  uploadFieldCode && onPendingFileChange?.(idx, uploadFieldCode, file)
                }
                renderConfig={
                  Object.keys(uploadCfg).length > 0
                    ? uploadCfg
                    : { bucket: "comprovantes", accept: "image/*,application/pdf" }
                }
                context={{ entity_id: entityId ?? undefined, record_id: reg.id ?? "new" }}
                buttonLabel={uploadAcao?.label ?? uploadActionFromBlocks?.label ?? "Anexar"}
                disabled={!(uploadResolved?.canExecute ?? canUpload)}
              />
            </div>
          )}
          {canDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(idx);
              }}
              className="h-8 w-8 text-destructive"
              aria-label="Remover"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function findUploadButtonBlock(blocks: import("@/hooks/useStatusFormulario").DynamicUiBlock[]) {
  for (const block of blocks) {
    if (block.type === "button" && block.action.type.startsWith("upload:")) {
      return block;
    }

    if (block.type === "list") {
      const nested = findUploadButtonBlock([block.itemLayout]);
      if (nested) return nested;
    }

    if (block.type === "section" || block.type === "row" || block.type === "stack" || block.type === "grid" || block.type === "card" || block.type === "form") {
      const nested = findUploadButtonBlock(block.children);
      if (nested) return nested;
    }
  }

  return null;
}

function BadgeChip({ badge }: { badge: ListaConfigBadge }) {
  const variant = badge.variant ?? "default";
  const cls =
    variant === "success"
      ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-400"
      : variant === "destructive"
        ? "bg-destructive/15 text-destructive border-destructive/30"
        : variant === "secondary"
          ? "bg-secondary text-secondary-foreground"
          : variant === "outline"
            ? "bg-transparent border-muted-foreground/30"
            : "bg-primary/15 text-primary border-primary/30";
  return (
    <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", cls)}>
      {badge.label}
    </Badge>
  );
}

function formatResumo(
  campo: FormularioCampo | undefined,
  value: string | null,
  item?: ListaConfigCampoResumo,
): string {
  if (value === null || value === undefined || value === "") return "";
  let formatted: string;
  if (!campo) {
    formatted = String(value);
  } else {
    const control = campo.ui_control ?? "";
    if (control === "select_static") {
      const op = (campo.opcoes ?? []).find((o) => o.valor === value);
      formatted = op?.label ?? String(value);
    } else if (campo.dado_tipo === "numeric" || campo.dado_tipo === "integer") {
      const n = Number(value);
      if (!isNaN(n)) {
        if (campo.code.includes("valor")) {
          formatted = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
        } else {
          formatted = String(n);
        }
      } else {
        formatted = String(value);
      }
    } else if (campo.dado_tipo === "boolean") {
      formatted = value === "true" ? "Sim" : "Não";
    } else {
      formatted = String(value);
    }
  }
  if (item && typeof item === "object") {
    const prefix = item.prefix ?? (item.label ? `${item.label}: ` : "");
    const suffix = item.suffix ?? "";
    return `${prefix}${formatted}${suffix}`;
  }
  return formatted;
}

function findActionLabel(
  acoes: ListaConfig["acoes"],
  tipo: "add" | "delete" | "upload" | "edit" | "lock_edit",
): string | undefined {
  return acoes?.find((a) => a.tipo === tipo)?.label;
}

function labelize(s: string | undefined): string {
  if (!s) return "Item";
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
}
