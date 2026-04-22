import type {
  DynamicUiActionConfig,
  DynamicUiBlock,
  DynamicUiLayoutRecord,
  EtapaDadosCampo,
  ListaConfigAcao,
  ListaConfigBadge,
  ListaConfigCampoResumo,
} from "@/hooks/useStatusFormulario";
import { ENTITY_LABELS } from "./dynamicFormBuilderUtils";

export interface DynamicFormLayoutConfig {
  dynamicUiLayout?: DynamicUiLayoutRecord | null;
  dataSourceType?: "etapa_dados" | "won_pagamentos";
  submitMode?: "global" | "section" | "none";
  interaction?: "form" | "visual_only" | "modal_edit" | "modal_create_edit";
  includeSingleFields?: boolean;
  includeMultiGroups?: boolean;
  singleFieldCodes?: string[];
  groupCodes?: string[];
  groupByEntity?: boolean;
  sectionOrder?: string[];
  groups?: Record<string, DynamicFormGroupLayoutConfig>;
}

export interface DynamicFormGroupCardLayoutConfig {
  summary?: ListaConfigCampoResumo[];
  badges?: ListaConfigBadge[];
  actions?: ListaConfigAcao[];
}

export interface DynamicFormGroupLayoutConfig {
  mode?: "form_repeater" | "card_collection";
  interaction?: "form" | "visual_only" | "modal_edit" | "modal_create_edit";
  submitMode?: "global" | "section" | "none";
  style?: {
    variant?: "default" | "inline" | "compact";
  };
  labels?: {
    singular?: string;
    plural?: string;
  };
  blocks?: DynamicUiBlock[];
  modal?: {
    mode?: "form" | "visual_only";
    fields?: "all_visible";
    fieldCodes?: string[];
  };
  card?: DynamicFormGroupCardLayoutConfig;
}

export interface ResolvedDynamicFormGroupLayout {
  mode: "form_repeater" | "card_collection";
  interaction: "form" | "visual_only" | "modal_edit" | "modal_create_edit";
  submitMode: "global" | "section" | "none";
  style: {
    variant: "default" | "inline" | "compact";
  };
  labels: {
    singular: string;
    plural: string;
  };
  card: {
    summary: ListaConfigCampoResumo[];
    badges: ListaConfigBadge[];
    actions: ListaConfigAcao[];
  };
  blocks: DynamicUiBlock[];
  modal: {
    mode: "form" | "visual_only";
    fields: "all_visible";
    fieldCodes?: string[];
  };
}

export interface DynamicFormSingleSection {
  key: string;
  type: "single";
  origem: string;
  label: string;
  campos: EtapaDadosCampo[];
}

export interface DynamicFormGroupSection {
  key: string;
  type: "group";
  code: string;
  label: string;
  grupo: EtapaDadosCampo;
  layout: ResolvedDynamicFormGroupLayout;
}

export type DynamicFormSection = DynamicFormSingleSection | DynamicFormGroupSection;

export interface ResolvedDynamicFormLayout {
  campos: EtapaDadosCampo[];
  singleSections: DynamicFormSingleSection[];
  multiGroups: EtapaDadosCampo[];
  sections: DynamicFormSection[];
}

const DEFAULT_LAYOUT: Required<Pick<DynamicFormLayoutConfig, "includeSingleFields" | "includeMultiGroups" | "groupByEntity">> = {
  includeSingleFields: true,
  includeMultiGroups: true,
  groupByEntity: true,
};

const DEFAULT_PAYMENT_BLOCKS: DynamicUiBlock[] = [
  {
    type: "list",
    itemName: "pagamento",
    style: "inline",
    itemLayout: {
      type: "card",
      style: "inline",
      children: [
        { type: "field", campo: "forma_pagamento" },
        { type: "field", campo: "valor", label: "Valor" },
        { type: "field", campo: "parcelas", label: "Parcelas", suffix: "x" },
        {
          type: "button",
          label: "Anexar comprovante",
          action: { type: "upload:link_comprovante", variant: "outline" },
        },
      ],
    },
    emptyLabel: "Nenhum pagamento cadastrado.",
  },
];

export function resolveDynamicFormLayout(
  campos: EtapaDadosCampo[],
  entidadeTipo: "won" | "lead" | "reuniao",
  layout?: DynamicFormLayoutConfig,
): ResolvedDynamicFormLayout {
  const config = { ...DEFAULT_LAYOUT, ...(layout ?? {}) };
  const dynamicUiConfig = (config.dynamicUiLayout?.config ?? {}) as Record<string, unknown>;
  const dynamicGroups = (dynamicUiConfig.groups ?? {}) as Record<string, DynamicFormGroupLayoutConfig>;
  const configGroups = { ...(config.groups ?? {}), ...dynamicGroups };
  const submitMode = (dynamicUiConfig.submitMode as DynamicFormLayoutConfig["submitMode"]) ?? config.submitMode;
  const interaction = (dynamicUiConfig.interaction as DynamicFormLayoutConfig["interaction"]) ?? config.interaction;
  const groupCodes = Array.isArray(dynamicUiConfig.groupCodes)
    ? dynamicUiConfig.groupCodes.filter((code): code is string => typeof code === "string")
    : config.groupCodes;
  const allowedSingles = config.singleFieldCodes ? new Set(config.singleFieldCodes) : null;
  const allowedGroups = groupCodes ? new Set(groupCodes) : null;

  const singleCampos = config.includeSingleFields
    ? campos.filter(
        (campo) =>
          campo.cardinalidade !== "multi_group" && (!allowedSingles || allowedSingles.has(campo.code)),
      )
    : [];

  const multiGroups = config.includeMultiGroups
    ? campos.filter(
        (campo) => campo.cardinalidade === "multi_group" && (!allowedGroups || allowedGroups.has(campo.code)),
      )
    : [];

  const singleSections = buildSingleSections(singleCampos, entidadeTipo, config.groupByEntity);
  const sections = sortSections([...singleSections, ...multiGroups.map((grupo) => {
    const groupLayout = resolveGroupLayout(grupo, configGroups?.[grupo.code], {
      interaction,
      submitMode,
    });
    return {
      key: `group:${grupo.code}`,
      type: "group" as const,
      code: grupo.code,
      label: groupLayout.labels.plural,
      grupo,
      layout: groupLayout,
    };
  })], config.sectionOrder ?? []);

  return {
    campos: [...singleCampos, ...multiGroups],
    singleSections,
    multiGroups,
    sections,
  };
}

function buildSingleSections(
  campos: EtapaDadosCampo[],
  entidadeTipo: "won" | "lead" | "reuniao",
  groupByEntity: boolean,
): DynamicFormSingleSection[] {
  if (campos.length === 0) return [];

  if (!groupByEntity) {
    return [
      {
        key: `single:${entidadeTipo}`,
        type: "single",
        origem: entidadeTipo,
        label: ENTITY_LABELS[entidadeTipo] ?? entidadeTipo,
        campos,
      },
    ];
  }

  const groups = new Map<string, EtapaDadosCampo[]>();
  campos.forEach((campo) => {
    const key = campo.entidade_origem ?? entidadeTipo;
    const current = groups.get(key) ?? [];
    current.push(campo);
    groups.set(key, current);
  });

  return Array.from(groups.entries()).map(([origem, groupedCampos]) => ({
    key: `single:${origem}`,
    type: "single",
    origem,
    label: ENTITY_LABELS[origem] ?? origem,
    campos: groupedCampos,
  }));
}

function sortSections(sections: DynamicFormSection[], sectionOrder: string[]) {
  if (sectionOrder.length === 0) return sections;

  const orderMap = new Map(sectionOrder.map((token, index) => [token, index]));

  return [...sections].sort((a, b) => getOrderIndex(a, orderMap) - getOrderIndex(b, orderMap));
}

function getOrderIndex(section: DynamicFormSection, orderMap: Map<string, number>) {
  const tokens =
    section.type === "group"
      ? [section.key, section.code, section.grupo.entidade_origem ?? section.code]
      : [section.key, section.origem];

  for (const token of tokens) {
    const idx = orderMap.get(token);
    if (idx !== undefined) return idx;
  }

  return Number.MAX_SAFE_INTEGER;
}

function resolveGroupLayout(
  grupo: EtapaDadosCampo,
  layout?: DynamicFormGroupLayoutConfig,
  fallback?: Pick<ResolvedDynamicFormGroupLayout, "interaction" | "submitMode">,
): ResolvedDynamicFormGroupLayout {
  const listaConfig = grupo.lista_config ?? {};
  const mergedActions = mergeActions(listaConfig.acoes ?? [], layout?.card?.actions ?? []);
  const singular =
    layout?.labels?.singular ??
    listaConfig.label_singular ??
    ENTITY_LABELS[grupo.entidade_origem ?? grupo.code] ??
    grupo.code;

  return {
    mode: layout?.mode ?? listaConfig.modo_render ?? "form_repeater",
    interaction: layout?.interaction ?? fallback?.interaction ?? "form",
    submitMode: layout?.submitMode ?? fallback?.submitMode ?? "global",
    style: {
      variant: layout?.style?.variant ?? listaConfig.layout?.variant ?? "default",
    },
    labels: {
      singular,
      plural: layout?.labels?.plural ?? listaConfig.label_plural ?? `${singular}s`,
    },
    card: {
      summary: layout?.card?.summary ?? listaConfig.campos_resumo ?? [],
      badges: layout?.card?.badges ?? listaConfig.badges ?? [],
      actions: mergedActions,
    },
    blocks: layout?.blocks ?? getDefaultBlocks(grupo.code),
    modal: {
      mode: layout?.modal?.mode ?? "form",
      fields: layout?.modal?.fields ?? "all_visible",
      fieldCodes: layout?.modal?.fieldCodes,
    },
  };
}

function getDefaultBlocks(groupCode: string): DynamicUiBlock[] {
  if (groupCode === "pagamento") {
    return DEFAULT_PAYMENT_BLOCKS;
  }

  return [];
}

function mergeActions(baseActions: ListaConfigAcao[], overrideActions: ListaConfigAcao[]) {
  const merged = [...baseActions];

  overrideActions.forEach((action) => {
    const index = merged.findIndex(
      (existing) => existing.tipo === action.tipo && existing.campo === action.campo,
    );

    if (index >= 0) {
      merged[index] = { ...merged[index], ...action };
      return;
    }

    merged.push(action);
  });

  return merged;
}