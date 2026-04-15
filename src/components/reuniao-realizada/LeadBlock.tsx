import { useState } from "react";
import { Trash2, UserRound, Phone, FileText } from "lucide-react";
import { AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { LeadData, FormErrors } from "@/hooks/useReferralForm";

interface LeadBlockProps {
  lead: LeadData;
  index: number;
  errors?: FormErrors["leads"] extends Record<string, infer V> ? V : never;
  onUpdate: (field: keyof Omit<LeadData, "id">, value: string) => void;
  onClear: () => void;
  onRemove: () => void;
  className?: string;
}

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function isLeadEmpty(lead: LeadData): boolean {
  return !lead.leadName && !lead.phone && !lead.notes;
}

const fieldClass =
  "h-11 w-full rounded-xl border border-input bg-secondary pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary hover:border-primary/50 transition-all duration-200";

const ErrorText = ({ msg }: { msg?: string }) =>
  msg ? <p className="mt-1 text-xs font-medium text-primary">{msg}</p> : null;

const IconPrefix = ({ children }: { children: React.ReactNode }) => (
  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
    {children}
  </span>
);

export default function LeadBlock({ lead, index, errors, onUpdate, onClear, onRemove, className }: LeadBlockProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [isRemoving, setIsRemoving] = useState(false);
  const title = lead.leadName || "Nova Lead";

  const handleClearClick = () => {
    if (isLeadEmpty(lead)) {
      triggerRemove(onRemove);
    } else {
      setStep(1);
    }
  };

  const triggerRemove = (callback: () => void) => {
    setIsRemoving(true);
    setTimeout(callback, 300);
  };

  return (
    <AccordionItem
      value={lead.id}
      className={`border border-border rounded-xl overflow-hidden bg-card mb-3 transition-all duration-200 ${isRemoving ? "animate-explode-out" : ""} ${className || ""}`}
    >
      <AccordionTrigger className="px-5 py-4 hover:no-underline">
        <span className="flex items-center gap-2 text-foreground font-semibold flex-wrap">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            {index + 1}
          </span>
          {title}
          {errors && Object.keys(errors).length > 0 && (
            <span className="text-xs font-medium text-primary ml-2">
              — Campos obrigatórios não preenchidos
            </span>
          )}
        </span>
      </AccordionTrigger>

      <AccordionContent className="px-5 pb-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Nome da Lead */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Nome da Lead</label>
            <div className="relative">
              <IconPrefix><UserRound className="h-4 w-4" /></IconPrefix>
              <input
                className={fieldClass}
                placeholder="Nome da lead"
                value={lead.leadName}
                onChange={(e) => onUpdate("leadName", e.target.value)}
              />
            </div>
            <ErrorText msg={errors?.leadName} />
          </div>

          {/* Telefone */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Telefone</label>
            <div className="relative">
              <IconPrefix><Phone className="h-4 w-4" /></IconPrefix>
              <input
                className={fieldClass}
                placeholder="(XX) 9XXXX-XXXX"
                value={lead.phone}
                onChange={(e) => onUpdate("phone", formatPhone(e.target.value))}
              />
            </div>
            <ErrorText msg={errors?.phone} />
          </div>

          {/* Observações */}
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-foreground">Observações</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-3 text-muted-foreground"><FileText className="h-4 w-4" /></span>
              <textarea
                className={`${fieldClass} min-h-[80px] py-3`}
                placeholder="Observações adicionais..."
                value={lead.notes}
                onChange={(e) => onUpdate("notes", e.target.value)}
              />
            </div>
            <ErrorText msg={errors?.notes} />
          </div>
        </div>

        {/* Limpar Bloco */}
        <div className="mt-4 flex justify-end">
          <AlertDialog open={step > 0} onOpenChange={(open) => { if (!open) setStep(0); }}>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                onClick={handleClearClick}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" /> Limpar Bloco
              </button>
            </AlertDialogTrigger>

            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-foreground">
                  {step === 1 ? "Limpar dados desta lead?" : "Esta ação não pode ser desfeita"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {step === 1
                    ? "Todos os campos desta lead serão apagados."
                    : "Tem certeza absoluta? Todos os dados desta lead serão perdidos."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-border">Cancelar</AlertDialogCancel>
                {step === 1 ? (
                  <AlertDialogAction
                    onClick={(e) => { e.preventDefault(); setStep(2); }}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Continuar
                  </AlertDialogAction>
                ) : (
                  <AlertDialogAction
                    onClick={() => { onClear(); setStep(0); }}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Limpar
                  </AlertDialogAction>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
