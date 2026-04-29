import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type UiControl =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "date"
  | "datetime"
  | "select_static"
  | "select_lookup"
  | "file_upload";

export interface RenderConfig {
  bucket?: string;
  accept?: string;
  max_mb?: number;
  path_template?: string;
  store?: "public_url" | "path";
  placeholder?: string;
  mask?: string;
  prefix?: string;
  icon?: string;
  [k: string]: unknown;
}

export interface ListaConfigBadge {
  campo: string;
  valor: string;
  label: string;
  variant?: "default" | "secondary" | "outline" | "success" | "destructive";
}

export interface ListaConfigAcao {
  tipo: "upload" | "delete" | "add" | "edit" | "lock_edit";
  campo?: string;
  label?: string;
  /** Permissão necessária para executar esta ação (ex.: "pagamento.deletar"). */
  permissao?: string | null;
}

export type ListaConfigCampoResumo =
  | string
  | { campo: string; prefix?: string; suffix?: string; label?: string };

export interface ListaConfig {
  modo_render?: "form_repeater" | "card_collection";
  acoes?: ListaConfigAcao[];
  campos_resumo?: ListaConfigCampoResumo[];
  badges?: ListaConfigBadge[];
  label_singular?: string;
  label_plural?: string;
  layout?: {
    variant?: "default" | "inline" | "compact";
  };
}

export interface FormularioCampo {
  entidade_atributo_id: number;
  code: string;
  label: string;
  dado_tipo: string;
  ui_control?: UiControl | string | null;
  lookup_config?: Record<string, unknown> | null;
  cardinalidade?: "single" | "multi" | "multi_group" | string;
  min_count?: number;
  ordem: number;
  obrigatorio: boolean;
  opcoes: { valor: string; label: string }[];
  entidade_origem?: string;
  editavel?: boolean;
  visivel?: boolean;
  permissao_ver?: string | null;
  permissao_editar?: string | null;
  render_config?: RenderConfig | null;
}

export interface EtapaDadosRow {
  id: number;
  valor: string | null;
}

/** A record inside a multi_group (e.g. one payment row) */
export interface MultiGroupRegistro {
  id: number | null;
  valores: Record<string, string | null>;
}

/**
 * Field returned by get_etapa_dados.
 *
 * For `cardinalidade='multi_group'`, the item describes a child entity
 * (e.g. "pagamento") with `campos[]` (column metadata) and `registros[]`
 * (one entry per existing row).
 */
export interface EtapaDadosCampo extends FormularioCampo {
  valor: string | null;
  rows?: EtapaDadosRow[] | null;
  // multi_group only
  campos?: FormularioCampo[];
  registros?: MultiGroupRegistro[];
  lista_config?: ListaConfig | null;
}

export type DynamicUiActionType =
  | "open_modal"
  | "save_form"
  | "delete_record"
  | "navigate"
  | "copy"
  | "noop"
  | `upload:${string}`
  | `edit_inline:${string}`;

export interface DynamicUiActionConfig {
  type: DynamicUiActionType;
  label?: string;
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
}

export interface DynamicUiFieldBlock {
  type: "field";
  campo: string;
  label?: string;
  action?: DynamicUiActionConfig;
  prefix?: string;
  suffix?: string;
}

export interface DynamicUiLabelBlock {
  type: "label";
  label: string;
  campo?: string;
  prefix?: string;
  suffix?: string;
}

export interface DynamicUiButtonBlock {
  type: "button";
  label: string;
  action: DynamicUiActionConfig;
}

export interface DynamicUiContainerBlock {
  type: "row" | "stack" | "grid" | "card" | "section" | "form";
  title?: string;
  style?: string;
  children: DynamicUiBlock[];
}

export interface DynamicUiListBlock {
  type: "list";
  itemName?: string;
  style?: string;
  itemLayout: DynamicUiBlock;
  emptyLabel?: string;
}

export interface DynamicUiModalTriggerBlock {
  type: "modal_trigger";
  label: string;
  action?: DynamicUiActionConfig;
}

export type DynamicUiBlock =
  | DynamicUiFieldBlock
  | DynamicUiLabelBlock
  | DynamicUiButtonBlock
  | DynamicUiContainerBlock
  | DynamicUiListBlock
  | DynamicUiModalTriggerBlock;

export interface DynamicUiLayoutRecord {
  id: string;
  code: string;
  label: string;
  entity_type: string;
  data_source_type: string;
  field_metadata_source_type: string;
  field_metadata_entity_type: string | null;
  field_metadata_status_id: number | null;
  config: Record<string, unknown>;
  ativo: boolean;
  created_at: string;
  updated_at: string;
}

export interface EntityFormFieldRecord extends FormularioCampo {}

export function useDynamicUiLayout(params: { layoutId?: string | null; layoutCode?: string | null }) {
  return useQuery({
    queryKey: ["dynamic-ui-layout", params.layoutId ?? null, params.layoutCode ?? null],
    queryFn: async () => {
      if (!params.layoutId && !params.layoutCode) return null;
      const { data, error } = await supabase.rpc("get_dynamic_ui_layout" as any, {
        p_id: params.layoutId ?? null,
        p_code: params.layoutCode ?? null,
      });
      if (error) throw error;
      const layout = (data ?? null) as DynamicUiLayoutRecord | null;
      if (!layout || !layout.id) return null;
      return layout;
    },
    enabled: Boolean(params.layoutId || params.layoutCode),
    staleTime: 60 * 1000,
  });
}

export function useStatusFormularioCampos(entidadeTipo: string, statusId: number | null) {
  return useQuery({
    queryKey: ["status-formulario", entidadeTipo, statusId],
    queryFn: async () => {
      if (!statusId) return [];
      const { data, error } = await supabase.rpc("get_status_formulario" as any, {
        p_entidade_tipo: entidadeTipo,
        p_status_id: statusId,
      });
      if (error) throw error;
      return (data as unknown as FormularioCampo[]) ?? [];
    },
    enabled: !!statusId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useEtapaDados(entidadeTipo: string, entityId: number | null, statusId: number | null) {
  return useQuery({
    queryKey: ["etapa-dados", entidadeTipo, entityId, statusId],
    queryFn: async () => {
      if (!entityId || !statusId) return [];
      const { data, error } = await supabase.rpc("get_etapa_dados" as any, {
        p_entidade_tipo: entidadeTipo,
        p_entity_id: entityId,
        p_status_id: statusId,
      });
      if (error) throw error;
      return (data as unknown as EtapaDadosCampo[]) ?? [];
    },
    enabled: !!entityId && !!statusId,
    staleTime: 0,
  });
}

export function useEntityFormFields(entidadeTipo: string | null | undefined) {
  return useQuery({
    queryKey: ["entity-form-fields", entidadeTipo],
    queryFn: async () => {
      if (!entidadeTipo) return [];
      const { data, error } = await supabase.rpc("get_entity_form_fields" as any, {
        p_entidade_tipo: entidadeTipo,
      });
      if (error) throw error;
      return (data as unknown as EntityFormFieldRecord[]) ?? [];
    },
    enabled: Boolean(entidadeTipo),
    staleTime: 2 * 60 * 1000,
  });
}

export function useSaveEtapaDados(entidadeTipo: string, entityId: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dados: Record<string, unknown>) => {
      if (!entityId) throw new Error("entityId required");
      const { error } = await supabase.rpc("save_etapa_dados" as any, {
        p_entidade_tipo: entidadeTipo,
        p_entity_id: entityId,
        p_dados: dados,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dados salvos com sucesso!");
      qc.invalidateQueries({ queryKey: ["etapa-dados", entidadeTipo, entityId] });
      qc.invalidateQueries({ queryKey: ["won-detail", entityId] });
      qc.invalidateQueries({ queryKey: ["won-pagamentos", entityId] });
    },
    onError: (error: Error) => {
      const message = error.message?.replace(/^save_etapa_dados:\s*/i, "") ?? "desconhecido";
      toast.error(`Erro ao salvar: ${message}`);
    },
  });
}

export function useUpsertStatusFormulario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      entidadeTipo: string;
      statusId: number;
      campos: { entidade_atributo_id: number; ordem: number; obrigatorio: boolean }[];
    }) => {
      const { error } = await supabase.rpc("upsert_status_formulario" as any, {
        p_entidade_tipo: params.entidadeTipo,
        p_status_id: params.statusId,
        p_campos: params.campos,
      });
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      toast.success("Campos do formulário salvos!");
      qc.invalidateQueries({ queryKey: ["status-formulario", vars.entidadeTipo, vars.statusId] });
    },
    onError: () => {
      toast.error("Erro ao salvar configuração");
    },
  });
}

/** Fetch attributes from multiple entity types for cross-entity config */
export function useMultiEntidadeAtributos(entidadeTipos: string[]) {
  return useQuery({
    queryKey: ["multi-entidade-atributos", ...entidadeTipos],
    queryFn: async () => {
      const results: { entidadeTipo: string; atributos: { id: number; code: string; label: string; dado_tipo: string }[] }[] = [];
      for (const tipo of entidadeTipos) {
        const { data, error } = await supabase.rpc("get_entidade_atributos" as any, { p_entidade_tipo: tipo });
        if (error) throw error;
        results.push({
          entidadeTipo: tipo,
          atributos: (data as unknown as { id: number; code: string; label: string; dado_tipo: string }[]) ?? [],
        });
      }
      return results;
    },
    staleTime: 10 * 60 * 1000,
  });
}
