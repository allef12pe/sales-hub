import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DynamicFormBuilder } from "./DynamicFormBuilder";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entidadeTipo: "won" | "lead" | "reuniao";
  entityId: number;
  statusId: number;
  statusLabel?: string;
  onComplete?: () => void;
}

/**
 * Modal genérico que aparece quando uma mudança de status é bloqueada
 * por campos obrigatórios faltantes. Renderiza o DynamicFormBuilder
 * para que o usuário preencha esses campos sem sair do contexto, e
 * dispara onComplete() ao salvar (geralmente reativa a transição).
 */
export function MissingFieldsModal({
  open,
  onOpenChange,
  entidadeTipo,
  entityId,
  statusId,
  statusLabel,
  onComplete,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle>Campos obrigatórios pendentes</DialogTitle>
          <DialogDescription>
            Preencha os campos abaixo para avançar
            {statusLabel ? ` para "${statusLabel}"` : ""}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <DynamicFormBuilder
            entidadeTipo={entidadeTipo}
            statusId={statusId}
            entityId={entityId}
            onSaved={() => {
              onComplete?.();
              onOpenChange(false);
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
