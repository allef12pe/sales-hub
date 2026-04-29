import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useEntityFormFields,
  useDynamicUiLayout,
  useEtapaDados,
  useSaveEtapaDados,
  type EtapaDadosCampo,
  type FormularioCampo,
  type MultiGroupRegistro,
} from "@/hooks/useStatusFormulario";
import { toast } from "sonner";
import { FieldRenderer, computeFieldState } from "./FieldRenderer";
import { EntityListRenderer } from "./EntityListRenderer";
import { EntityRecordModal } from "./EntityRecordModal";
import { useFileUpload } from "@/hooks/useFileUpload";
import type { FileUploadRenderConfig } from "./FileUploadField";
import { resolveFieldRules } from "./fieldRuleUtils";
import {
  resolveDynamicFormLayout,
  type DynamicFormLayoutConfig,
} from "./dynamicFormLayout";
import { usePermissoes } from "@/hooks/usePermissoes";
import {
  buildEtapaPayload,
  cloneGroupValues,
  createPagamentoGroupValues,
  createGroupValues,
  createSingleValues,
  type GroupValues,
  type PendingUploads,
  type SingleValues,
  validateEtapaPayload,
} from "./dynamicFormBuilderUtils";
import { useWonPagamentos } from "@/hooks/useWonPagamentos";

interface Props {
  entidadeTipo: "won" | "lead" | "reuniao";
  statusId: number;
  entityId: number;
  onSaved?: () => void;
  renderMode?: "inline" | "card";
  layout?: DynamicFormLayoutConfig;
  dynamicLayoutCode?: string;
  hideGlobalSave?: boolean;
}

export function DynamicFormBuilder({
  entidadeTipo,
  statusId,
  entityId,
  onSaved,
  renderMode = "inline",
  layout,
  dynamicLayoutCode,
  hideGlobalSave = false,
}: Props) {
  const { hasPermission, isAdmin } = usePermissoes();
  const { data: dynamicUiLayout, isLoading: isLoadingLayout } = useDynamicUiLayout({ layoutCode: dynamicLayoutCode });
  const effectiveLayout = useMemo(
    () => ({
      ...(layout ?? {}),
      dynamicUiLayout: dynamicUiLayout ?? layout?.dynamicUiLayout,
      dataSourceType:
        (dynamicUiLayout?.data_source_type as DynamicFormLayoutConfig["dataSourceType"] | undefined) ??
        layout?.dataSourceType,
    }),
    [dynamicUiLayout, layout],
  );
  const { data: rawCampos, isLoading } = useEtapaDados(entidadeTipo, entityId, statusId);
  // The RPC `get_etapa_dados` returns multi_group entries with code
  // `__group_<origem>__`. We normalize them here to the short `<origem>` code
  // so the layout/UI engine matches `dynamic_ui_layout.config.groups.<origem>`.
  // When persisting back via `save_etapa_dados`, we re-wrap to the long form.
  const campos = useMemo(() => {
    return (rawCampos ?? []).map((campo) => {
      if (campo.cardinalidade === "multi_group") {
        const m = /^__group_(.+)__$/.exec(campo.code);
        if (m) return { ...campo, code: m[1] };
      }
      return campo;
    });
  }, [rawCampos]);
  const metadataEntityType =
    dynamicUiLayout?.field_metadata_source_type === "entity_attributes"
      ? dynamicUiLayout.field_metadata_entity_type
      : null;
  const metadataGroupCode = useMemo(() => {
    const config = (dynamicUiLayout?.config ?? {}) as Record<string, unknown>;
    const configuredGroupCodes = Array.isArray(config.groupCodes)
      ? config.groupCodes.filter((code): code is string => typeof code === "string")
      : [];
    return configuredGroupCodes[0] ?? metadataEntityType ?? "pagamento";
  }, [dynamicUiLayout?.config, metadataEntityType]);
  const { data: entityFields = [], isLoading: isLoadingEntityFields } = useEntityFormFields(metadataEntityType);
  const { data: pagamentos = [], isLoading: isLoadingPagamentos } = useWonPagamentos(
    effectiveLayout.dataSourceType === "won_pagamentos" && entidadeTipo === "won" ? entityId : null,
  );
  const saveMutation = useSaveEtapaDados(entidadeTipo, entityId);
  const { upload } = useFileUpload();
  const [singleValues, setSingleValues] = useState<SingleValues>({});
  const [groupValues, setGroupValues] = useState<GroupValues>({});
  const [initialized, setInitialized] = useState(false);
  const [modalGroupCode, setModalGroupCode] = useState<string | null>(null);
  const [modalRecordIdx, setModalRecordIdx] = useState<number | null>(null);
  // Pending file uploads keyed by groupCode → recordIdx → fieldCode → File
  const [pendingUploads, setPendingUploads] = useState<PendingUploads>({});
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);

  const resolvedCampos = useMemo(() => {
    if (dynamicUiLayout?.field_metadata_source_type !== "entity_attributes") {
      return campos ?? [];
    }

    const groupFields = entityFields.map((field, index) => ({
      ...field,
      cardinalidade: "single" as const,
      obrigatorio: field.obrigatorio ?? false,
      ordem: field.ordem ?? index,
      entidade_origem: field.entidade_origem ?? metadataEntityType ?? metadataGroupCode,
    })) satisfies FormularioCampo[];

    if (groupFields.length === 0) return [];

    const syntheticGroup: EtapaDadosCampo = {
      entidade_atributo_id: -1,
      code: metadataGroupCode,
      label: metadataGroupCode,
      dado_tipo: "group",
      ui_control: null,
      lookup_config: null,
      cardinalidade: "multi_group",
      min_count: 0,
      ordem: 0,
      obrigatorio: false,
      opcoes: [],
      entidade_origem: metadataEntityType ?? metadataGroupCode,
      editavel: true,
      visivel: true,
      permissao_ver: null,
      permissao_editar: null,
      render_config: null,
      valor: null,
      campos: groupFields,
      registros: createPagamentoGroupValues(pagamentos),
      lista_config: null,
    };

    return [syntheticGroup];
  }, [campos, dynamicUiLayout, entityFields, metadataEntityType, metadataGroupCode, pagamentos]);

  useEffect(() => {
    if (resolvedCampos && !initialized) {
      setSingleValues(createSingleValues(resolvedCampos));
      setGroupValues(createGroupValues(resolvedCampos));
      setInitialized(true);
    }
  }, [resolvedCampos, initialized]);

  useEffect(() => {
    setInitialized(false);
  }, [statusId, entityId]);

  const resolvedLayout = useMemo(
    () => resolveDynamicFormLayout(resolvedCampos ?? [], entidadeTipo, effectiveLayout),
    [resolvedCampos, effectiveLayout, entidadeTipo],
  );

  const { sections, singleSections, multiGroups } = resolvedLayout;
  const effectiveGroupValues = useMemo(() => {
    if (effectiveLayout.dataSourceType !== "won_pagamentos") return groupValues;
    return {
      ...groupValues,
      [metadataGroupCode]: createPagamentoGroupValues(pagamentos),
    } satisfies GroupValues;
  }, [effectiveLayout.dataSourceType, groupValues, metadataGroupCode, pagamentos]);
  const modalGroupSection = useMemo(
    () => sections.find((section): section is Extract<typeof section, { type: "group" }> => section.type === "group" && section.code === modalGroupCode),
    [modalGroupCode, sections],
  );

  const setSingle = (code: string, val: string) =>
    setSingleValues((prev) => ({ ...prev, [code]: val }));

  const updateGroupField = (groupCode: string, idx: number, fieldCode: string, val: string) =>
    setGroupValues((prev) => {
      const arr = [...(prev[groupCode] ?? [])];
      const reg = arr[idx];
      if (!reg) return prev;
      arr[idx] = { ...reg, valores: { ...(reg.valores ?? {}), [fieldCode]: val } };
      return { ...prev, [groupCode]: arr };
    });

  const openNewRecord = (groupCode: string) => {
    setModalGroupCode(groupCode);
    setModalRecordIdx(null);
  };

  const openExistingRecord = (groupCode: string, idx: number) => {
    setModalGroupCode(groupCode);
    setModalRecordIdx(idx);
  };

  const closeModal = () => {
    setModalGroupCode(null);
    setModalRecordIdx(null);
  };

  const removeGroupRecord = (groupCode: string, idx: number) =>
    setGroupValues((prev) => {
      const arr = [...(prev[groupCode] ?? [])];
      arr.splice(idx, 1);
      return { ...prev, [groupCode]: arr };
    });

  const persistGroupRecord = (
    groupCode: string,
    idx: number | null,
    valores: Record<string, string | null>,
  ) => {
    const current = effectiveGroupValues[groupCode] ?? [];
    let nextArr: MultiGroupRegistro[];
    if (idx === null) {
      nextArr = [...current, { id: null, valores }];
    } else {
      nextArr = current.map((r, i) => (i === idx ? { ...r, valores } : r));
    }
    // Optimistic state update
    setGroupValues((prev) => ({ ...prev, [groupCode]: nextArr }));
    // Persist this group only via save_etapa_dados.
    // RPC expects multi_group keys in the form `__group_<origem>__`.
    const grupoMeta = (resolvedCampos ?? []).find((c) => c.code === groupCode);
    const origem = grupoMeta?.entidade_origem ?? groupCode;
    const rpcKey = `__group_${origem}__`;
    const payload: Record<string, unknown> = {
      [rpcKey]: nextArr.map((r) => ({ id: r.id ?? null, valores: r.valores ?? {} })),
    };
    saveMutation.mutate(payload, {
      onSuccess: () => {
        closeModal();
      },
    });
  };

  const handlePendingFile = (
    groupCode: string,
    idx: number,
    fieldCode: string,
    file: File | null,
  ) => {
    setPendingUploads((prev) => {
      const next = { ...prev };
      const groupMap = { ...(next[groupCode] ?? {}) };
      const recMap = { ...(groupMap[idx] ?? {}) };
      if (file) {
        recMap[fieldCode] = file;
      } else {
        delete recMap[fieldCode];
      }
      if (Object.keys(recMap).length === 0) {
        delete groupMap[idx];
      } else {
        groupMap[idx] = recMap;
      }
      if (Object.keys(groupMap).length === 0) {
        delete next[groupCode];
      } else {
        next[groupCode] = groupMap;
      }
      return next;
    });
  };


  const handleSave = async () => {
    if (!resolvedCampos) return;

    const missing = validateEtapaPayload(
      resolvedLayout.campos,
      singleValues,
      effectiveGroupValues,
      pendingUploads,
      entidadeTipo,
      { isAdmin, hasPermission },
    );

    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.join(", ")}`);
      return;
    }

    const resolvedGroups: GroupValues = cloneGroupValues(effectiveGroupValues);
    const pendingEntries: Array<{
      groupCode: string;
      idx: number;
      fieldCode: string;
      file: File;
    }> = [];
    Object.entries(pendingUploads).forEach(([groupCode, byIdx]) => {
      Object.entries(byIdx).forEach(([idxStr, byField]) => {
        Object.entries(byField).forEach(([fieldCode, file]) => {
          pendingEntries.push({ groupCode, idx: Number(idxStr), fieldCode, file });
        });
      });
    });

    if (pendingEntries.length > 0) {
      setIsUploadingFiles(true);
      try {
        for (const { groupCode, idx, fieldCode, file } of pendingEntries) {
          const grupo = (resolvedLayout.campos ?? []).find((c) => c.code === groupCode);
          const campoMeta = grupo?.campos?.find((f) => f.code === fieldCode);
          const cfg = (campoMeta?.render_config ?? {}) as FileUploadRenderConfig;
          const reg = (resolvedGroups[groupCode] ?? [])[idx];
          const url = await upload(file, {
            bucket: cfg.bucket ?? "comprovantes",
            pathTemplate: cfg.path_template,
            store: cfg.store ?? "public_url",
            context: {
              entity_id: entityId,
              record_id: reg?.id ?? "new",
            },
          });
          if (!url) {
            toast.error(`Falha ao enviar arquivo: ${file.name}`);
            setIsUploadingFiles(false);
            return;
          }
          const arr = [...(resolvedGroups[groupCode] ?? [])];
          const r = arr[idx];
          if (r) {
            arr[idx] = { ...r, valores: { ...(r.valores ?? {}), [fieldCode]: url } };
            resolvedGroups[groupCode] = arr;
          }
        }
      } finally {
        setIsUploadingFiles(false);
      }
    }

    const payload = buildEtapaPayload(resolvedLayout.campos, singleValues, resolvedGroups);

    setGroupValues(resolvedGroups);
    setPendingUploads({});
    saveMutation.mutate(payload, { onSuccess: () => onSaved?.() });
  };

  if (isLoading || isLoadingPagamentos || isLoadingEntityFields || isLoadingLayout) {
    return (
      <div className="space-y-4 py-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-3/4" />
      </div>
    );
  }

  if (!resolvedCampos || resolvedCampos.length === 0) {
    return (
      <div className="text-sm text-muted-foreground italic py-8 text-center">
        Nenhum campo configurado para esta etapa.
      </div>
    );
  }

  const containerClass = renderMode === "card" ? "border rounded-lg p-4 space-y-4" : "space-y-4";

  return (
    <div className={containerClass}>
      <div className="space-y-5">
        {/* Single-value fields grouped by origem */}
        {sections.map((section) => {
          if (section.type === "single") {
            return (
              <div key={section.key} className="space-y-3">
                {(singleSections.length > 1 || multiGroups.length > 0) && (
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {section.label}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {section.campos.map((campo) => {
                    const v = singleValues[campo.code] ?? "";
                    const rules = resolveFieldRules(campo, {
                      value: v,
                      permissionContext: { isAdmin, hasPermission },
                    });
                    const state = computeFieldState(v, rules.required, rules.canEdit, rules.showRestrictedMissing);
                    return (
                      <FieldRenderer
                        key={`${section.origem}-${campo.code}`}
                        campo={campo}
                        value={v}
                        onChange={(val) => setSingle(campo.code, val)}
                        state={state}
                        uploadContext={{ entity_id: entityId }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          }

          const grupo = section.grupo;
          return (
            <EntityListRenderer
              key={section.key}
              grupo={grupo}
              layout={section.layout}
               registros={effectiveGroupValues[grupo.code] ?? []}
              onUpdateField={(idx, fieldCode, val) => updateGroupField(grupo.code, idx, fieldCode, val)}
              onAdd={() => openNewRecord(grupo.code)}
              onRemove={(idx) => removeGroupRecord(grupo.code, idx)}
              onOpenRecord={(idx) => openExistingRecord(grupo.code, idx)}
              pendingFiles={pendingUploads[grupo.code]}
              onPendingFileChange={(idx, fieldCode, file) =>
                handlePendingFile(grupo.code, idx, fieldCode, file)
              }
              entityId={entityId}
            />
          );
        })}
      </div>

      {!hideGlobalSave && sections.some((section) => section.type === "single" || section.layout.submitMode !== "none") && (
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            disabled={saveMutation.isPending || isUploadingFiles}
            size="sm"
          >
            {isUploadingFiles
              ? "Enviando arquivos..."
              : saveMutation.isPending
                ? "Salvando..."
                : "Salvar"}
          </Button>
        </div>
      )}

      {modalGroupCode && (() => {
        const grupo = multiGroups.find((g) => g.code === modalGroupCode);
        if (!grupo) return null;
        const registro =
          modalRecordIdx !== null
             ? (effectiveGroupValues[modalGroupCode] ?? [])[modalRecordIdx] ?? null
            : null;
        return (
          <EntityRecordModal
            open
            onOpenChange={(o) => {
              if (!o) closeModal();
            }}
            grupo={grupo}
            layout={modalGroupSection?.layout}
            registro={registro}
            entityId={entityId}
            isSaving={saveMutation.isPending}
            onSubmit={(valores) =>
              persistGroupRecord(modalGroupCode, modalRecordIdx, valores)
            }
          />
        );
      })()}
    </div>
  );
}
