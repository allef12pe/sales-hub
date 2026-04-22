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
