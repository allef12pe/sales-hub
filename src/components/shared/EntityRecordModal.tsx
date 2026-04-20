import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FieldRenderer, computeFieldState } from "./FieldRenderer";
import type { EtapaDadosCampo, MultiGroupRegistro } from "@/hooks/useStatusFormulario";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grupo: EtapaDadosCampo;
  registro: MultiGroupRegistro | null; // null = novo
  entityId?: number | null;
  isSaving?: boolean;
  onSubmit: (valores: Record<string, string | null>) => void;
}

export function EntityRecordModal({
  open,
  onOpenChange,
  grupo,
  registro,
  entityId,
  isSaving,
  onSubmit,
}: Props) {
  const isNew = registro === null || registro?.id == null;
  const labelSingular = grupo.lista_config?.label_singular ?? "Registro";

  const [valores, setValores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const initial: Record<string, string> = {};
    (grupo.campos ?? []).forEach((c) => {
      const raw = registro?.valores?.[c.code];
      initial[c.code] = raw == null ? "" : String(raw);
    });
    setValores(initial);
  }, [open, registro, grupo.campos]);

  const camposEditaveis = useMemo(
    () =>
      (grupo.campos ?? []).filter((c) => {
        if (!(c.visivel ?? true)) return false;
        // Metadata-driven: hide field while creating a new record
        const cfg = (c.render_config ?? {}) as Record<string, unknown>;
        if (isNew && cfg.hide_on_create === true) return false;
        return true;
      }),
    [grupo.campos, isNew],
  );

  const handleChange = (code: string, val: string) =>
    setValores((prev) => ({ ...prev, [code]: val }));

  const handleSubmit = () => {
    const missing: string[] = [];
    (grupo.campos ?? []).forEach((c) => {
      if (c.obrigatorio && !(valores[c.code] ?? "").trim() && (c.editavel ?? true)) {
        missing.push(c.label);
      }
    });
    if (missing.length > 0) {
      toast.error(`Preencha: ${missing.join(", ")}`);
      return;
    }
    const out: Record<string, string | null> = {};
    Object.entries(valores).forEach(([k, v]) => {
      out[k] = v;
    });
    onSubmit(out);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isNew ? `Novo ${labelSingular.toLowerCase()}` : `Editar ${labelSingular.toLowerCase()}`}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          {camposEditaveis.map((campo) => {
            const v = valores[campo.code] ?? "";
            const editavel = campo.editavel ?? true;
            const state = computeFieldState(v, !!campo.obrigatorio, editavel);
            // Force "form" mode (not inline_edit) inside the modal
            const camposObj = {
              ...(campo as EtapaDadosCampo),
              valor: v,
              cardinalidade: "single" as const,
              render_config: {
                ...(campo.render_config ?? {}),
                display_mode: "form",
              },
            };
            return (
              <FieldRenderer
                key={campo.code}
                campo={camposObj}
                value={v}
                onChange={(val) => handleChange(campo.code, val)}
                state={state}
                uploadContext={{
                  entity_id: entityId ?? undefined,
                  record_id: registro?.id ?? "new",
                }}
              />
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
