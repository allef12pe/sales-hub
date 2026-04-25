import type { DynamicUiActionConfig, DynamicUiBlock, FormularioCampo } from "@/hooks/useStatusFormulario";
import { resolveFieldRules, resolveMultiGroupActionRules, type PermissionContext } from "./fieldRuleUtils";

export interface ResolvedDynamicUiAction {
  action: DynamicUiActionConfig;
  canRender: boolean;
  canExecute: boolean;
  fieldCode?: string;
}

export function resolveDynamicUiAction(
  action: DynamicUiActionConfig | undefined,
  campos: FormularioCampo[],
  valores: Record<string, string | null>,
  options: {
    isNewRecord?: boolean;
    permissionContext?: PermissionContext;
  } = {},
): ResolvedDynamicUiAction | null {
  if (!action) return null;

  const fieldCode = getActionFieldCode(action.type);
  if (!fieldCode) {
    return {
      action,
      canRender: true,
      canExecute: true,
    };
  }

  const grupo = { campos };
  const rules = resolveMultiGroupActionRules(grupo, {
    fieldCode,
    valores,
    isNewRecord: options.isNewRecord,
    permissionContext: options.permissionContext,
  });

  return {
    action,
    fieldCode,
    canRender: rules.canRender,
    canExecute: rules.canEdit,
  };
}

export function getActionFieldCode(actionType: DynamicUiActionConfig["type"]) {
  if (actionType.startsWith("upload:")) return actionType.slice("upload:".length);
  if (actionType.startsWith("edit_inline:")) return actionType.slice("edit_inline:".length);
  return undefined;
}

export function getVisibleFieldCodesFromBlocks(
  blocks: DynamicUiBlock[],
  campos: FormularioCampo[],
  values: Record<string, string | null>,
  options: {
    isNewRecord?: boolean;
    permissionContext?: PermissionContext;
  } = {},
) {
  const campoMap = new Map(campos.map((campo) => [campo.code, campo]));
  const codes = new Set<string>();

  const walk = (items: DynamicUiBlock[]) => {
    items.forEach((block) => {
      if (block.type === "field") {
        const campo = campoMap.get(block.campo);
        if (!campo) return;
        const rules = resolveFieldRules(campo, {
          value: values[block.campo] ?? "",
          isNewRecord: options.isNewRecord,
          permissionContext: options.permissionContext,
          allowRestrictedMissing: false,
        });
        if (rules.shouldRender) codes.add(block.campo);
        return;
      }

      if (block.type === "button") {
        const resolved = resolveDynamicUiAction(block.action, campos, values, options);
        if (resolved?.fieldCode && resolved.canRender) codes.add(resolved.fieldCode);
        return;
      }

      if (block.type === "section" || block.type === "row" || block.type === "stack" || block.type === "grid" || block.type === "card" || block.type === "form") {
        walk(block.children);
        return;
      }

      if (block.type === "list") {
        walk([block.itemLayout]);
      }
    });
  };

  walk(blocks);
  return Array.from(codes);
}