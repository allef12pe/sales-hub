import type { EtapaDadosCampo, ListaConfigAcao, ListaConfigBadge, ListaConfigCampoResumo } from "@/hooks/useStatusFormulario";
import { ENTITY_LABELS } from "./dynamicFormBuilderUtils";

export interface DynamicFormLayoutConfig {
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
  style?: {
    variant?: "default" | "inline" | "compact";
  };
  labels?: {
    singular?: string;
    plural?: string;
  };
  card?: DynamicFormGroupCardLayoutConfig;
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
  layout?: DynamicFormGroupLayoutConfig;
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

export function resolveDynamicFormLayout(
  campos: EtapaDadosCampo[],
  entidadeTipo: "won" | "lead" | "reuniao",
  layout?: DynamicFormLayoutConfig,
): ResolvedDynamicFormLayout {
  const config = { ...DEFAULT_LAYOUT, ...(layout ?? {}) };
  const allowedSingles = config.singleFieldCodes ? new Set(config.singleFieldCodes) : null;
  const allowedGroups = config.groupCodes ? new Set(config.groupCodes) : null;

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
    const groupLayout = config.groups?.[grupo.code];
    return {
      key: `group:${grupo.code}`,
      type: "group" as const,
      code: grupo.code,
      label:
        groupLayout?.labels?.plural ??
        grupo.lista_config?.label_plural ??
        ENTITY_LABELS[grupo.entidade_origem ?? grupo.code] ??
        grupo.code,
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