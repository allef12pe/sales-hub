import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FieldRenderer, computeFieldState } from "./FieldRenderer";
import type { EtapaDadosCampo, MultiGroupRegistro } from "@/hooks/useStatusFormulario";
import { resolveFieldRules, resolveMultiGroupRecordRules } from "./fieldRuleUtils";
import { usePermissoes } from "@/hooks/usePermissoes";
import type { ResolvedDynamicFormGroupLayout } from "./dynamicFormLayout";
import { getVisibleFieldCodesFromBlocks } from "./dynamicUiRuntime";
import { buildInitialModalValues, pickEditablePayload, toRendererCampo } from "./dynamicFormBuilderUtils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grupo: EtapaDadosCampo;
  layout?: ResolvedDynamicFormGroupLayout;
  registro: MultiGroupRegistro | null; // null = novo
  entityId?: number | null;
  isSaving?: boolean;
  /** When true, all fields render in read-only mode and Save is hidden. */
  readOnly?: boolean;
  onSubmit: (valores: Record<string, string | null>) => void;
}

export function EntityRecordModal({
  open,
  onOpenChange,
  grupo,
  layout,
  registro,
  entityId,
  isSaving,
  readOnly = false,
  onSubmit,
}: Props) {
  const { hasPermission, isAdmin } = usePermissoes();
  const isNew = registro === null || registro?.id == null;
  const labelSingular = layout?.labels.singular ?? grupo.lista_config?.label_singular ?? "Registro";
  const recordRules = useMemo(
    () =>
      resolveMultiGroupRecordRules({
        campos: grupo.campos,
        actions: layout?.card.actions ?? grupo.lista_config?.acoes,
      }, {
        valores: registro?.valores ?? {},
        isNewRecord: isNew,
        permissionContext: { isAdmin, hasPermission },
      }),
    [grupo.campos, grupo.lista_config?.acoes, hasPermission, isAdmin, isNew, layout?.card.actions, registro?.valores],
  );

  const [valores, setValores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setValores(buildInitialModalValues(grupo.campos, registro));
  }, [open, registro, grupo.campos]);

  const camposEditaveis = useMemo(
    () => {
      const visibleByLayout = layout?.modal.fieldCodes?.length
        ? new Set(layout.modal.fieldCodes)
        : layout?.modal.fields !== "all_visible" && layout?.blocks?.length
          ? new Set(
              getVisibleFieldCodesFromBlocks(
                layout.blocks,
                grupo.campos ?? [],
                registro?.valores ?? {},
                {
                  isNewRecord: isNew,
                  permissionContext: { isAdmin, hasPermission },
                },
              ),
            )
          : null;

      return (grupo.campos ?? []).filter((c) => {
        if (visibleByLayout && !visibleByLayout.has(c.code)) return false;
        const value = (registro?.valores?.[c.code] ?? "") as string;
        const rules = resolveFieldRules(c, {
          value,
          isNewRecord: isNew,
          permissionContext: { isAdmin, hasPermission },
          allowRestrictedMissing: false,
        });
        return rules.shouldRender;
      });
    },
    [grupo.campos, hasPermission, isAdmin, isNew, layout?.blocks, layout?.modal.fieldCodes, layout?.modal.fields, registro?.valores],
  );

  const handleChange = (code: string, val: string) =>
    setValores((prev) => ({ ...prev, [code]: val }));

  const handleSubmit = () => {
    const missing: string[] = [];
    (grupo.campos ?? []).forEach((c) => {
      const rules = resolveFieldRules(c, {
        value: valores[c.code] ?? "",
        isNewRecord: isNew,
        permissionContext: { isAdmin, hasPermission },
        allowRestrictedMissing: false,
      });
      // Only block on missing required fields the user can actually edit.
      if (rules.missing && rules.canEdit) {
        missing.push(c.label);
      }
    });
    if (missing.length > 0) {
      toast.error(`Preencha: ${missing.join(", ")}`);
      return;
    }
    // Single source of truth: only send fields the user can edit; on new
    // records, drop empty strings so DB column DEFAULTs apply (e.g. `pago`).
    const out = pickEditablePayload(
      grupo.campos,
      valores,
      { isAdmin, hasPermission },
      { isNewRecord: isNew },
    );
    onSubmit(out);
  };

  const modalReadOnly = readOnly || recordRules.readOnly;

  const title = modalReadOnly
    ? `Detalhes — ${labelSingular.toLowerCase()}`
    : isNew
      ? `Novo ${labelSingular.toLowerCase()}`
      : `Editar ${labelSingular.toLowerCase()}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          {camposEditaveis.map((campo) => {
            const v = valores[campo.code] ?? "";
            const rules = resolveFieldRules(campo, {
              value: v,
              isNewRecord: isNew,
              permissionContext: { isAdmin, hasPermission },
              allowRestrictedMissing: false,
            });
            const effectiveCanEdit = !modalReadOnly && rules.canEdit;
            const state = computeFieldState(v, rules.required, effectiveCanEdit, rules.showRestrictedMissing);
            // Inside create/edit modals we always render direct inputs — never
            // the inline-edit (pencil) variant — so empty fields are easy to
            // fill in. The inline-edit affordance only makes sense in lists/cards.
            const rendererCampo = toRendererCampo(campo, v, {
              editable: effectiveCanEdit,
              forceFormMode: true,
            });
            return (
              <FieldRenderer
                key={campo.code}
                campo={rendererCampo}
                value={v}
                onChange={(val) => handleChange(campo.code, val)}
                state={state}
                uploadContext={{
                  entity_id: entityId ?? undefined,
                  record_id: registro?.id ?? "new",
                }}
              />
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>
            {modalReadOnly ? "Fechar" : "Cancelar"}
          </Button>
          {!modalReadOnly && (
            <Button onClick={handleSubmit} disabled={isSaving}>
              {isSaving ? "Salvando..." : "Salvar"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
