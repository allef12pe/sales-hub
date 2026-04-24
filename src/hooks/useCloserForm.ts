import { useState, useEffect, useCallback } from "react";

export interface CloserFormData {
  // Section 1 — Informações Básicas
  closerName: string;
  meetingDate: string;
  meetingTime: string;
  sdrId: string;
  leadNumber: string;

  // Section 2 — Avaliação Inicial
  didClose: string; // "sim" | "nao" | ""
  confidence: number; // 1-5
  leadStage: string;
  lostDescription: string;
  lostReasonId: string;

  // Section 3 — Processo de Vendas
  alignedExpectations: string; // "sim" | "nao" | ""
  confirmedBant: string;
  hitDecisionMakers: string;
  productSolvesPain: string; // "sim" | "nao_perguntei" | "incompativel" | ""
  salesDetails: string;

  // Section 4 — Proposta Comercial
  proposalPresented: string;
  proposalValue: string;
  product: string; // "12P NEW!" | "12XP" | ""

  // Section 5 — Follow-up
  miniBriefing: string;
  objection: string;
  scheduledReturn: string; // "sim" | "nao" | ""
  returnDate: string;
}

export type CloserFormErrors = Partial<Record<
  "closerName" | "meetingDate" | "sdrId" | "didClose" | "confidence" | "leadStage" |
  "alignedExpectations" | "confirmedBant" | "hitDecisionMakers" | "productSolvesPain" |
  "lostReasonId",
  string
>>;

const STORAGE_KEY = "closer-form-draft-v2";

export function isLostStage(stage: string): boolean {
  if (!stage) return false;
  const normalized = stage.toLowerCase();
  return normalized.includes("lost") || normalized.includes("retrabalho");
}


const defaultFormData: CloserFormData = {
  closerName: "",
  meetingDate: "",
  meetingTime: "",
  sdrId: "",
  leadNumber: "",
  didClose: "",
  confidence: 0,
  leadStage: "",
  lostDescription: "",
  lostReasonId: "",
  alignedExpectations: "",
  confirmedBant: "",
  hitDecisionMakers: "",
  productSolvesPain: "",
  salesDetails: "",
  proposalPresented: "",
  proposalValue: "",
  product: "",
  miniBriefing: "",
  objection: "",
  scheduledReturn: "",
  returnDate: "",
};

function loadDraft(): CloserFormData {
  try {
    // Migração: limpa drafts antigos com schema obsoleto
    try { localStorage.removeItem("closer-form-draft"); } catch {}
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...defaultFormData, ...parsed };
    }
  } catch {}
  return { ...defaultFormData };
}

export function formatCurrency(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10);
  const formatted = (num / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `R$ ${formatted}`;
}

export function useCloserForm() {
  const [formData, setFormData] = useState<CloserFormData>(loadDraft);
  const [errors, setErrors] = useState<CloserFormErrors>({});

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
  }, [formData]);

  const updateField = useCallback(<K extends keyof CloserFormData>(field: K, value: CloserFormData[K]) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      // Se mudou o stage para algo que não é lost/retrabalho, limpa os campos relacionados
      if (field === "leadStage" && !isLostStage(value as string)) {
        next.lostDescription = "";
        next.lostReasonId = "";
      }
      return next;
    });
    setErrors((prev) => {
      if (field in prev) {
        const next = { ...prev };
        delete next[field as keyof CloserFormErrors];
        return next;
      }
      return prev;
    });
  }, []);

  const clearAll = useCallback(() => {
    setFormData((prev) => ({ ...defaultFormData, closerName: prev.closerName }));
    setErrors({});
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const validateAll = useCallback((): boolean => {
    const newErrors: CloserFormErrors = {};
    if (!formData.closerName) newErrors.closerName = "Obrigatório";
    if (!formData.meetingDate) newErrors.meetingDate = "Obrigatório";
    if (!formData.sdrId) newErrors.sdrId = "Obrigatório";
    if (!formData.didClose) newErrors.didClose = "Obrigatório";
    if (formData.confidence <= 0) newErrors.confidence = "Obrigatório";
    if (!formData.leadStage) newErrors.leadStage = "Obrigatório";
    if (isLostStage(formData.leadStage) && !formData.lostReasonId) {
      newErrors.lostReasonId = "Obrigatório";
    }
    if (!formData.alignedExpectations) newErrors.alignedExpectations = "Obrigatório";
    if (!formData.confirmedBant) newErrors.confirmedBant = "Obrigatório";
    if (!formData.hitDecisionMakers) newErrors.hitDecisionMakers = "Obrigatório";
    if (!formData.productSolvesPain) newErrors.productSolvesPain = "Obrigatório";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  return { formData, errors, updateField, clearAll, validateAll };
}
