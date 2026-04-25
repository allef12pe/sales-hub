import { useState, useEffect, useCallback } from "react";

export interface LeadData {
  id: string;
  leadName: string;
  phone: string;
  notes: string;
}

export interface HeaderData {
  sdrName: string;
  closer: string;
  nutshellId: string;
}

export interface FormErrors {
  closer?: string;
  nutshellId?: string;
  leads?: Record<string, Partial<Record<keyof Omit<LeadData, "id">, string>>>;
}

interface ReferralDraft {
  header: HeaderData;
  leads: LeadData[];
}

const STORAGE_KEY = "referral-draft";

const createEmptyLead = (): LeadData => ({
  id: crypto.randomUUID(),
  leadName: "",
  phone: "",
  notes: "",
});

const defaultHeader: HeaderData = {
  sdrName: "",
  closer: "",
  nutshellId: "",
};

function loadDraft(): ReferralDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReferralDraft;
      if (parsed.header && Array.isArray(parsed.leads)) return parsed;
    }
  } catch {}
  return { header: { ...defaultHeader }, leads: [] };
}

export function useReferralForm() {
  const [header, setHeader] = useState<HeaderData>(() => loadDraft().header);
  const [leads, setLeads] = useState<LeadData[]>(() => loadDraft().leads);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ header, leads }));
  }, [header, leads]);

  const updateHeader = useCallback((field: keyof HeaderData, value: string) => {
    setHeader((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }, []);

  const addLead = useCallback(() => {
    setLeads((prev) => [...prev, createEmptyLead()]);
  }, []);

  const updateLead = useCallback((id: string, field: keyof Omit<LeadData, "id">, value: string) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
    setErrors((prev) => {
      if (!prev.leads?.[id]) return prev;
      const leadErrors = { ...prev.leads[id] };
      delete leadErrors[field];
      return { ...prev, leads: { ...prev.leads, [id]: leadErrors } };
    });
  }, []);

  const clearLead = useCallback((id: string) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, leadName: "", phone: "", notes: "" }
          : l
      )
    );
  }, []);

  const removeLead = useCallback((id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setHeader((prev) => ({ ...defaultHeader, sdrName: prev.sdrName }));
    setLeads([]);
    setErrors({});
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const validate = useCallback((): boolean => {
    if (leads.length === 0) {
      setErrors({});
      return true;
    }

    const newErrors: FormErrors = {};
    const leadErrors: FormErrors["leads"] = {};
    leads.forEach((lead) => {
      const e: Partial<Record<keyof Omit<LeadData, "id">, string>> = {};
      if (!lead.leadName) e.leadName = "Obrigatório";
      if (!lead.phone) e.phone = "Obrigatório";
      
      if (Object.keys(e).length > 0) leadErrors[lead.id] = e;
    });

    if (Object.keys(leadErrors).length > 0) newErrors.leads = leadErrors;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [leads]);

  return {
    header,
    leads,
    errors,
    updateHeader,
    addLead,
    updateLead,
    clearLead,
    removeLead,
    clearAll,
    validate,
  };
}
