import type { EtapaDadosCampo, FormularioCampo } from "@/hooks/useStatusFormulario";

type DynamicField = EtapaDadosCampo | FormularioCampo;

export interface PermissionContext {
  isAdmin: boolean;
  hasPermission: (permission: string, segmentoId?: number) => boolean;
}

export interface ResolveFieldOptions {
  value?: string | null;
  pendingFile?: boolean;
  isNewRecord?: boolean;
  permissionContext?: PermissionContext;
}

export interface ResolvedFieldRules {
  canSee: boolean;
  canEdit: boolean;
  shouldRender: boolean;
  required: boolean;
  missing: boolean;
  showRestrictedMissing: boolean;
  helperText?: string;
}

function hasValue(value?: string | null, pendingFile?: boolean) {
  return Boolean((value ?? "").toString().trim()) || pendingFile === true;
}

export function shouldSkipFieldValidation(campo: DynamicField, isNewRecord = false) {
  const cfg = (campo.render_config ?? {}) as Record<string, unknown>;
  return isNewRecord && cfg.hide_on_create === true;
}

export function resolveFieldRules(
  campo: DynamicField,
  {
    value,
    pendingFile = false,
    isNewRecord = false,
    permissionContext,
  }: ResolveFieldOptions = {},
): ResolvedFieldRules {
  const required = Boolean(campo.obrigatorio) && !shouldSkipFieldValidation(campo, isNewRecord);
  const baseVisible = campo.visivel ?? true;
  const editableByMeta = campo.editavel ?? true;

  const hasViewPermission =
    !permissionContext ||
    !campo.permissao_ver ||
    permissionContext.isAdmin ||
    permissionContext.hasPermission(campo.permissao_ver);

  const hasEditPermission =
    !permissionContext ||
    !campo.permissao_editar ||
    permissionContext.isAdmin ||
    permissionContext.hasPermission(campo.permissao_editar);

  const canSee = baseVisible && hasViewPermission;
  const canEdit = canSee && editableByMeta && hasEditPermission;
  const missing = required && !hasValue(value, pendingFile);
  const showRestrictedMissing =
    baseVisible &&
    missing &&
    !hasViewPermission &&
    (!hasEditPermission || !editableByMeta);

  return {
    canSee,
    canEdit,
    shouldRender: canSee || showRestrictedMissing,
    required,
    missing,
    showRestrictedMissing,
    helperText: showRestrictedMissing ? "Pendente — você não tem permissão para editar este campo." : undefined,
  };
}