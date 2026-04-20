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

interface Props {
  entidadeTipo: "won" | "lead" | "reuniao";
  statusId: number;
  entityId: number;
  onSaved?: () => void;
  renderMode?: "inline" | "card";
}

const ENTITY_LABELS: Record<string, string> = {
  won: "Venda",
  lead: "Lead",
  reuniao: "Reunião",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
  contrato: "Contrato",
};

type SingleValues = Record<string, string>;
type GroupValues = Record<string, MultiGroupRegistro[]>;

export function DynamicFormBuilder({
  entidadeTipo,
  statusId,
  entityId,
  onSaved,
  renderMode = "inline",
}: Props) {
  const { data: campos, isLoading } = useEtapaDados(entidadeTipo, entityId, statusId);
  const saveMutation = useSaveEtapaDados(entidadeTipo, entityId);
  const { upload } = useFileUpload();
  const [singleValues, setSingleValues] = useState<SingleValues>({});
  const [groupValues, setGroupValues] = useState<GroupValues>({});
  const [initialized, setInitialized] = useState(false);
  const [modalGroupCode, setModalGroupCode] = useState<string | null>(null);
  const [modalRecordIdx, setModalRecordIdx] = useState<number | null>(null);
  // Pending file uploads keyed by groupCode → recordIdx → fieldCode → File
  const [pendingUploads, setPendingUploads] = useState<
    Record<string, Record<number, Record<string, File>>>
  >({});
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

  const hasPendingFile = (groupCode: string, idx: number, fieldCode: string) =>
    !!pendingUploads[groupCode]?.[idx]?.[fieldCode];

  const handleSave = async () => {
    if (!campos) return;

    // 1) Resolve pending uploads first — produce a working copy of group values
    //    with URLs filled in for every pending file.
    const resolvedGroups: GroupValues = { ...groupValues };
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

    // 2) Validate using resolved values
    const missing: string[] = [];
    const payload: Record<string, unknown> = {};

    campos.forEach((c) => {
      if (c.cardinalidade === "multi_group") {
        const registros = resolvedGroups[c.code] ?? [];
        const minCount = c.min_count ?? 0;
        const requiredFields = (c.campos ?? []).filter((f) => f.obrigatorio);

        if (minCount > 0 && registros.length < minCount) {
          missing.push(
            `${ENTITY_LABELS[c.entidade_origem ?? ""] ?? c.entidade_origem}: pelo menos ${minCount} registro(s)`,
          );
        }
        registros.forEach((r, idx) => {
          const isNewRecord = r.id == null;
          requiredFields.forEach((f) => {
            const cfg = (f.render_config ?? {}) as Record<string, unknown>;
            if (isNewRecord && cfg.hide_on_create === true) return;
            const v = (r.valores?.[f.code] ?? "").toString().trim();
            if (!v) {
              missing.push(
                `${ENTITY_LABELS[c.entidade_origem ?? ""] ?? c.entidade_origem} ${idx + 1}: ${f.label}`,
              );
            }
          });
        });

        payload[c.code] = registros.map((r) => ({
          id: r.id ?? null,
          valores: r.valores ?? {},
        }));
      } else {
        const v = singleValues[c.code] ?? "";
        if (c.obrigatorio && !v.toString().trim()) {
          missing.push(
            `${ENTITY_LABELS[c.entidade_origem ?? entidadeTipo] ?? c.entidade_origem}: ${c.label}`,
          );
        }
        payload[c.code] = v;
      }
    });

    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.join(", ")}`);
      return;
    }

    // 3) Commit resolved values to local state and persist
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
                const editavel = campo.editavel ?? true;
                const state = computeFieldState(v, campo.obrigatorio, editavel);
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
            onPersistField={(idx, fieldCode, val) => {
              // Persist a single field change (used by uploads) by sending the
              // entire group payload — the RPC upserts/updates each record.
              const current = groupValues[grupo.code] ?? [];
              const updated = current.map((r, i) =>
                i === idx
                  ? { ...r, valores: { ...(r.valores ?? {}), [fieldCode]: val } }
                  : r,
              );
              setGroupValues((prev) => ({ ...prev, [grupo.code]: updated }));
              saveMutation.mutate({
                [grupo.code]: updated.map((r) => ({ id: r.id ?? null, valores: r.valores ?? {} })),
              });
            }}
            entityId={entityId}
          />
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} disabled={saveMutation.isPending} size="sm">
          {saveMutation.isPending ? "Salvando..." : "Salvar"}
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
