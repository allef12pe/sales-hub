import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useEtapaDados,
  useSaveEtapaDados,
  type EtapaDadosCampo,
  type MultiGroupRegistro,
} from "@/hooks/useStatusFormulario";
import { toast } from "sonner";
import { FieldRenderer, computeFieldState } from "./FieldRenderer";
import { EntityListRenderer } from "./EntityListRenderer";
import { EntityRecordModal } from "./EntityRecordModal";
import { useFileUpload } from "@/hooks/useFileUpload";
import type { FileUploadRenderConfig } from "./FileUploadField";
import { resolveFieldRules } from "./fieldRuleUtils";
import { usePermissoes } from "@/hooks/usePermissoes";
import {
  buildEtapaPayload,
  cloneGroupValues,
  ENTITY_LABELS,
  type GroupValues,
  type PendingUploads,
  type SingleValues,
  validateEtapaPayload,
} from "./dynamicFormBuilderUtils";

interface Props {
  entidadeTipo: "won" | "lead" | "reuniao";
  statusId: number;
  entityId: number;
  onSaved?: () => void;
  renderMode?: "inline" | "card";
}

export function DynamicFormBuilder({
  entidadeTipo,
  statusId,
  entityId,
  onSaved,
  renderMode = "inline",
}: Props) {
  const { hasPermission, isAdmin } = usePermissoes();
  const { data: campos, isLoading } = useEtapaDados(entidadeTipo, entityId, statusId);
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

  useEffect(() => {
    if (campos && !initialized) {
      const single: SingleValues = {};
      const groups: GroupValues = {};
      campos.forEach((c) => {
        if (c.cardinalidade === "multi_group") {
          groups[c.code] = (c.registros ?? []).map((r) => ({
            id: r.id,
            valores: { ...(r.valores ?? {}) } as Record<string, string | null>,
          }));
        } else {
          single[c.code] = c.valor ?? "";
        }
      });
      setSingleValues(single);
      setGroupValues(groups);
      setInitialized(true);
    }
  }, [campos, initialized]);

  useEffect(() => {
    setInitialized(false);
  }, [statusId, entityId]);

  const groupedSingleCampos = useMemo(() => {
    const groups = new Map<string, EtapaDadosCampo[]>();
    (campos ?? [])
      .filter((c) => c.cardinalidade !== "multi_group")
      .forEach((campo) => {
        const key = campo.entidade_origem ?? entidadeTipo;
        const current = groups.get(key) ?? [];
        current.push(campo);
        groups.set(key, current);
      });
    return Array.from(groups.entries());
  }, [campos, entidadeTipo]);

  const multiGroups = useMemo(
    () => (campos ?? []).filter((c) => c.cardinalidade === "multi_group"),
    [campos],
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
    const current = groupValues[groupCode] ?? [];
    let nextArr: MultiGroupRegistro[];
    if (idx === null) {
      nextArr = [...current, { id: null, valores }];
    } else {
      nextArr = current.map((r, i) => (i === idx ? { ...r, valores } : r));
    }
    // Optimistic state update
    setGroupValues((prev) => ({ ...prev, [groupCode]: nextArr }));
    // Persist this group only via save_etapa_dados
    const payload: Record<string, unknown> = {
      [groupCode]: nextArr.map((r) => ({ id: r.id ?? null, valores: r.valores ?? {} })),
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
    if (!campos) return;

    const missing = validateEtapaPayload(
      campos,
      singleValues,
      groupValues,
      pendingUploads,
      entidadeTipo,
    );

    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.join(", ")}`);
      return;
    }

    const resolvedGroups: GroupValues = cloneGroupValues(groupValues);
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
          const grupo = (campos ?? []).find((c) => c.code === groupCode);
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

    const payload = buildEtapaPayload(campos, singleValues, resolvedGroups);

    setGroupValues(resolvedGroups);
    setPendingUploads({});
    saveMutation.mutate(payload, { onSuccess: () => onSaved?.() });
  };

  if (isLoading) {
    return (
      <div className="space-y-4 py-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-3/4" />
      </div>
    );
  }

  if (!campos || campos.length === 0) {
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
        {groupedSingleCampos.map(([origem, camposGrupo]) => (
          <div key={origem} className="space-y-3">
            {(groupedSingleCampos.length > 1 || multiGroups.length > 0) && (
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                {ENTITY_LABELS[origem] ?? origem}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {camposGrupo.map((campo) => {
                const v = singleValues[campo.code] ?? "";
                 const rules = resolveFieldRules(campo, {
                   value: v,
                   permissionContext: { isAdmin, hasPermission },
                 });
                const state = computeFieldState(v, rules.required, rules.canEdit, rules.showRestrictedMissing);
                return (
                  <FieldRenderer
                    key={`${origem}-${campo.code}`}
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
        ))}

        {/* Multi-group sections (one per child entity, e.g. pagamento) */}
        {multiGroups.map((grupo) => (
          <EntityListRenderer
            key={grupo.code}
            grupo={grupo}
            registros={groupValues[grupo.code] ?? []}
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
        ))}
      </div>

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

      {modalGroupCode && (() => {
        const grupo = multiGroups.find((g) => g.code === modalGroupCode);
        if (!grupo) return null;
        const registro =
          modalRecordIdx !== null
            ? (groupValues[modalGroupCode] ?? [])[modalRecordIdx] ?? null
            : null;
        // Existing records become read-only when metadata declares "lock_edit".
        const isExisting = modalRecordIdx !== null && (registro?.id ?? null) !== null;
        const lockEdit = (grupo.lista_config?.acoes ?? []).some(
          (a) => a.tipo === "lock_edit",
        );
               const readOnly = isExisting && lockEdit;
        return (
          <EntityRecordModal
            open
            onOpenChange={(o) => {
              if (!o) closeModal();
            }}
            grupo={grupo}
            registro={registro}
            entityId={entityId}
            isSaving={saveMutation.isPending}
            readOnly={readOnly}
            onSubmit={(valores) =>
              persistGroupRecord(modalGroupCode, modalRecordIdx, valores)
            }
          />
        );
      })()}
    </div>
  );
}
