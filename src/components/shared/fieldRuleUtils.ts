import type { EtapaDadosCampo, FormularioCampo, ListaConfig, ListaConfigAcao } from "@/hooks/useStatusFormulario";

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

export interface MultiGroupRecordRules {
  canOpen: boolean;
  readOnly: boolean;
  canDelete: boolean;
  lockEdit: boolean;
}

export interface ResolvedMultiGroupActionRules {
  canRender: boolean;
  canEdit: boolean;
}

interface MultiGroupRuleTarget {
  lista_config?: ListaConfig | null;
  campos?: FormularioCampo[];
  actions?: ListaConfigAcao[];
}

export interface ResolvedMultiGroupActionRules {
  canRender: boolean;
  canEdit: boolean;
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

export function resolveMultiGroupRecordRules(
  grupo: MultiGroupRuleTarget,
  {
    valores = {},
    isNewRecord = false,
    permissionContext,
  }: {
    valores?: Record<string, string | null>;
    isNewRecord?: boolean;
    permissionContext?: PermissionContext;
  } = {},
): MultiGroupRecordRules {
  const acoes = grupo.actions ?? grupo.lista_config?.acoes ?? [];
  const lockEdit = !isNewRecord && acoes.some((acao) => acao.tipo === "lock_edit");
  const visibleFields = (grupo.campos ?? []).map((campo) =>
    resolveFieldRules(campo, {
      value: (valores[campo.code] ?? "") as string,
      isNewRecord,
      permissionContext,
    }),
  );

  const anyVisible = visibleFields.some((rules) => rules.shouldRender);
  const anyEditable = !lockEdit && visibleFields.some((rules) => rules.canEdit);

  return {
    canOpen: anyVisible,
    readOnly: !anyEditable,
    canDelete: acoes.some((acao) => acao.tipo === "delete"),
    lockEdit,
  };
}

export function resolveMultiGroupActionRules(
  grupo: MultiGroupRuleTarget,
  {
    fieldCode,
    valores = {},
    isNewRecord = false,
    permissionContext,
  }: {
    fieldCode?: string;
    valores?: Record<string, string | null>;
    isNewRecord?: boolean;
    permissionContext?: PermissionContext;
  },
): ResolvedMultiGroupActionRules {
  const recordRules = resolveMultiGroupRecordRules(grupo, {
    valores,
    isNewRecord,
    permissionContext,
  });

  if (!fieldCode) {
    return {
      canRender: recordRules.canOpen,
      canEdit: !recordRules.readOnly,
    };
  }

  const campo = (grupo.campos ?? []).find((item) => item.code === fieldCode);
  if (!campo) {
    return { canRender: false, canEdit: false };
  }

  const fieldRules = resolveFieldRules(campo, {
    value: (valores[fieldCode] ?? "") as string,
    isNewRecord,
    permissionContext,
  });

  return {
    canRender: recordRules.canOpen && fieldRules.shouldRender,
    canEdit: !recordRules.lockEdit && fieldRules.canEdit,
  };
}

export function resolveMultiGroupActionRules(
  grupo: MultiGroupRuleTarget,
  {
    fieldCode,
    valores = {},
    isNewRecord = false,
    permissionContext,
  }: {
    fieldCode?: string;
    valores?: Record<string, string | null>;
    isNewRecord?: boolean;
    permissionContext?: PermissionContext;
  },
): ResolvedMultiGroupActionRules {
  const recordRules = resolveMultiGroupRecordRules(grupo, {
    valores,
    isNewRecord,
    permissionContext,
  });

  if (!fieldCode) {
    return {
      canRender: recordRules.canOpen,
      canEdit: !recordRules.readOnly,
    };
  }

  const campo = (grupo.campos ?? []).find((item) => item.code === fieldCode);
  if (!campo) {
    return { canRender: false, canEdit: false };
  }

  const fieldRules = resolveFieldRules(campo, {
    value: (valores[fieldCode] ?? "") as string,
    isNewRecord,
    permissionContext,
  });

  return {
    canRender: recordRules.canOpen && fieldRules.shouldRender,
    canEdit: !recordRules.lockEdit && fieldRules.canEdit,
  };
}