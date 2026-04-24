import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  ChevronUp,
  Loader2,
  Calendar as CalendarIcon,
  Clock,
  Star,
  ChevronDown,
  Search,
  Lock,
  Send,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import LeadBlock from "@/components/reuniao-realizada/LeadBlock";
import { useCloserForm, formatCurrency, isLostStage } from "@/hooks/useCloserForm";
import { useLostOutcomes } from "@/hooks/useLostOutcomes";
import { useReferralForm } from "@/hooks/useReferralForm";
import { useAuth } from "@/contexts/AuthContext";
import { useNutshellLookup } from "@/hooks/useNutshellLookup";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface Sdr {
  id: string;
  name: string;
  email: string;
  nutshellId: number | null;
  avatarUrl?: string;
}

function optimizeAvatarUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}width=64&height=64&resize=cover&quality=80`;
}

const fieldClass =
  "h-11 w-full rounded-xl border border-input bg-secondary px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary hover:border-primary/50 transition-all duration-200";

function formatDateTimeMask(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 12);
  let masked = "";
  if (digits.length > 0) masked += digits.substring(0, 2);
  if (digits.length > 2) masked += "/" + digits.substring(2, 4);
  if (digits.length > 4) masked += "/" + digits.substring(4, 8);
  if (digits.length > 8) masked += " " + digits.substring(8, 10);
  if (digits.length > 10) masked += ":" + digits.substring(10, 12);
  return masked;
}

function normalizeDateTime(raw: string): string {
  const match = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?$/);
  if (!match) return raw;
  const [, dd, mm, yyyy, hh, min] = match;
  const hasTime = hh !== undefined && min !== undefined;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), hasTime ? Number(hh) : 0, hasTime ? Number(min) : 0);
  if (isNaN(d.getTime())) return raw;
  const ndd = String(d.getDate()).padStart(2, "0");
  const nmm = String(d.getMonth() + 1).padStart(2, "0");
  const nyyyy = d.getFullYear();
  if (!hasTime) return `${ndd}/${nmm}/${nyyyy}`;
  const nhh = String(d.getHours()).padStart(2, "0");
  const nmin = String(d.getMinutes()).padStart(2, "0");
  return `${ndd}/${nmm}/${nyyyy} ${nhh}:${nmin}`;
}

interface LeadEtapa {
  id: number;
  nutshell_id: number;
  nome: string;
}

const PAIN_OPTIONS = [
  { value: "sim", label: "Sim", bool: true as boolean | null },
  { value: "nao", label: "Não", bool: false as boolean | null },
  { value: "nao_perguntei", label: "Não perguntei", bool: null as boolean | null },
];

interface Produto {
  id: number;
  nome: string;
  nutshellId: number;
}

function YesNoRadio({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  return (
    <RadioGroup value={value} onValueChange={onChange} className="flex gap-3">
      {[
        { val: "sim", label: "Sim" },
        { val: "nao", label: "Não" },
      ].map(({ val, label }) => (
        <div
          key={val}
          tabIndex={0}
          onClick={() => onChange(val)}
          onKeyDown={(e) => { if (e.key === "Enter") onChange(val); }}
          className={cn(
            "flex items-center gap-2 rounded-lg border px-4 py-2.5 cursor-pointer transition-all duration-200 select-none",
            value === val
              ? "border-primary bg-primary/10 text-foreground"
              : "border-input bg-secondary text-muted-foreground hover:border-primary/50",
          )}
        >
          <RadioGroupItem value={val} id={`${name}-${val}`} />
          <Label htmlFor={`${name}-${val}`} className="text-sm font-medium cursor-pointer">
            {label}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}

function ConfidenceScale({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-lg border text-sm font-semibold transition-all duration-200",
            value >= n
              ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20"
              : "border-input bg-secondary text-muted-foreground hover:border-primary/50 hover:text-foreground",
          )}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-foreground">{children}</label>;
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{msg}</p>;
}

function SectionErrorBadge({ hasErrors }: { hasErrors: boolean }) {
  if (!hasErrors) return null;
  return <span className="ml-2 text-xs font-medium text-destructive">— Campos obrigatórios não preenchidos</span>;
}

export default function ReuniaoRealizada() {
  const navigate = useNavigate();
  const { formData, errors: closerErrors, updateField, clearAll: clearCloserForm, validateAll } = useCloserForm();
  const {
    leads,
    errors,
    addLead,
    updateLead,
    clearLead,
    removeLead,
    clearAll: clearLeads,
    validate: validateLeads,
  } = useReferralForm();

  const showLostFields = isLostStage(formData.leadStage);
  const { data: lostOutcomes = [], isLoading: isLoadingLostOutcomes } = useLostOutcomes(showLostFields);

  const { user } = useAuth();
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [openSections, setOpenSections] = useState<string[]>([
    "section-0", "section-1", "section-2", "section-3", "section-4", "section-5", "section-6",
  ]);
  const [sdrList, setSdrList] = useState<Sdr[]>([]);
  const [isLoadingSdrList, setIsLoadingSdrList] = useState(true);
  const [productList, setProductList] = useState<Produto[]>([]);
  const [leadEtapas, setLeadEtapas] = useState<LeadEtapa[]>([]);

  const {
    status: lookupStatus,
    result: lookupResult,
    search: lookupSearch,
    clearResult: clearLookup,
  } = useNutshellLookup();
  const [leadNumberInput, setLeadNumberInput] = useState(formData.leadNumber || "");
  const sectionsLocked = lookupStatus !== "found";

  const [openLeadItems, setOpenLeadItems] = useState<string[]>(() => leads.map((l) => l.id));
  const [newLeadId, setNewLeadId] = useState<string | null>(null);
  const prevLeadCount = useRef(leads.length);
  const [noLeadsStep, setNoLeadsStep] = useState<0 | 1 | 2>(0);

  // Sync closer name from logged-in user
  const closerSynced = useRef(false);
  useEffect(() => {
    if (user && !closerSynced.current) {
      updateField("closerName", user.name);
      closerSynced.current = true;
    }
  }, [user, updateField]);

  // Fetch SDR list
  useEffect(() => {
    let cancelled = false;
    const SDR_CACHE_KEY = "sdr-list-cache";
    const CACHE_MAX_AGE = 30 * 60 * 1000;

    try {
      const raw = sessionStorage.getItem(SDR_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Date.now() - cached.timestamp < CACHE_MAX_AGE && Array.isArray(cached.list)) {
          setSdrList(cached.list);
          setIsLoadingSdrList(false);
        }
      }
    } catch {}

    async function fetchSdrs() {
      try {
        const { data, error } = await supabase.rpc("get_usuarios_by_funcao", { p_funcao: "SDR" });
        if (error) throw error;
        const list: Sdr[] = Array.isArray(data)
          ? data.map((item: any) => ({
              id: String(item.id),
              name: item.nome,
              email: item.email ?? "",
              nutshellId: item.nutshell_id ?? null,
              avatarUrl: optimizeAvatarUrl(item.photo_url),
            }))
          : [];
        if (!cancelled) {
          setSdrList(list);
          setIsLoadingSdrList(false);
          sessionStorage.setItem(SDR_CACHE_KEY, JSON.stringify({ list, timestamp: Date.now() }));
        }
      } catch (err) {
        console.error("Error fetching SDR list:", err);
        if (!cancelled) setIsLoadingSdrList(false);
      }
    }
    fetchSdrs();

    async function fetchProducts() {
      try {
        const { data, error } = await supabase.rpc("get_produtos_ativos" as any);
        if (error) throw error;
        if (!cancelled && Array.isArray(data)) {
          setProductList(data.map((p: any) => ({ id: Number(p.id), nome: p.nome, nutshellId: Number(p.nutshell_id) })));
        }
      } catch (err) {
        console.error("Error fetching products:", err);
      }
    }
    fetchProducts();

    async function fetchEtapas() {
      try {
        const { data, error } = await supabase.rpc("get_lead_etapas_closer" as any);
        if (error) throw error;
        if (!cancelled && Array.isArray(data)) {
          setLeadEtapas(data.map((e: any) => ({ id: Number(e.id), nutshell_id: Number(e.nutshell_id), nome: e.nome })));
        }
      } catch (err) {
        console.error("Error fetching lead etapas:", err);
      }
    }
    fetchEtapas();

    return () => { cancelled = true; };
  }, []);

  // Scroll listener
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track new leads
  useEffect(() => {
    if (leads.length > prevLeadCount.current) {
      const newest = leads[leads.length - 1];
      setNewLeadId(newest.id);
      setOpenLeadItems((prev) => [...prev, newest.id]);
      const timer = setTimeout(() => setNewLeadId(null), 400);
      prevLeadCount.current = leads.length;
      return () => clearTimeout(timer);
    }
    prevLeadCount.current = leads.length;
  }, [leads]);

  const handleClearAll = useCallback(() => {
    closerSynced.current = false;
    clearCloserForm();
    clearLeads();
    clearLookup();
    setLeadNumberInput("");
  }, [clearCloserForm, clearLeads, clearLookup]);

  useEffect(() => {
    const handler = () => handleClearAll();
    window.addEventListener("referral-clear-all", handler);
    return () => window.removeEventListener("referral-clear-all", handler);
  }, [handleClearAll]);

  useEffect(() => {
    if (lookupStatus === "found") {
      updateField("leadNumber", leadNumberInput);
    }
  }, [lookupStatus, leadNumberInput, updateField]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const doSubmit = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const sdr = sdrList.find((s) => s.id === formData.sdrId);
      const produto = productList.find((p) => p.nome === formData.product);
      const digits = formData.proposalValue.replace(/\D/g, "");
      const rawValue = digits ? (parseInt(digits, 10) / 100).toFixed(2) : "";

      const dataHoraReuniao = (() => {
        if (!formData.meetingDate) return "";
        const d = new Date(formData.meetingDate);
        const datePart = format(d, "dd/MM/yyyy", { locale: ptBR });
        const timePart = formData.meetingTime || "";
        return `${datePart} ${timePart || "00:00"}`;
      })();

      const payload = {
        closer: {
          id: user?.analyticsId ?? null,
          name: user?.name ?? "",
          email: user?.email ?? "",
          nutshellId: user?.nutshellId ?? null,
        },
        lead: {
          leadNumber: leadNumberInput,
          nutshellId: lookupResult?.nutshellLeadId ?? null,
          cliente: lookupResult?.cliente ?? "",
          empresa: lookupResult?.empresa ?? "",
        },
        sdr: sdr
          ? { id: sdr.id, name: sdr.name, email: sdr.email, nutshellId: sdr.nutshellId }
          : null,
        reuniao: {
          dataHoraReuniao,
          fechou: formData.didClose,
          confianca: formData.confidence,
          estagioLead: (() => {
            const found = leadEtapas.find((s) => s.nome === formData.leadStage);
            return found
              ? { id: found.id, nutshellId: found.nutshell_id, nome: found.nome }
              : { id: null, nutshellId: null, nome: formData.leadStage };
          })(),
          lostDescricao: isLostStage(formData.leadStage) ? formData.lostDescription : "",
          lostMotivo: (() => {
            if (!isLostStage(formData.leadStage) || !formData.lostReasonId) return null;
            const o = lostOutcomes.find((x) => String(x.id) === formData.lostReasonId);
            return o ? { id: o.id, nutshellId: o.nutshell_id, nome: o.nome } : null;
          })(),
          alinhouExpectativas: formData.alignedExpectations,
          confirmouBant: formData.confirmedBant,
          atingiuDecisores: formData.hitDecisionMakers,
          produtoResolveDor: PAIN_OPTIONS.find((o) => o.value === formData.productSolvesPain)?.bool ?? null,
          detalhesVenda: formData.salesDetails,
          propostaApresentada: formData.proposalPresented,
          valorProposta: rawValue,
          produto: produto ? { id: produto.id, nome: produto.nome, nutshellId: produto.nutshellId } : null,
          miniBriefing: formData.miniBriefing,
          objecao: formData.objection,
          marcouRetorno: formData.scheduledReturn,
          dataRetorno: formData.returnDate
            ? (formData.returnDate.length === 10 ? `${formData.returnDate} 00:00` : formData.returnDate)
            : "",
        },
        indicacoes: leads.map((l) => ({
          leadName: l.leadName,
          phone: l.phone,
          notes: l.notes,
        })),
        metadata: {
          submittedAt: new Date().toISOString(),
          source: "closer-form",
        },
      };

      const response = await fetch("https://ops.metodo12p.com.br/webhook/ea70de47-ffc7-4134-a50d-a78fb70f52f5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      toast.success("RR enviado com sucesso!", { description: "Os dados foram registrados." });
      setNoLeadsStep(0);
      clearCloserForm();
      clearLeads();
      clearLookup();
      setLeadNumberInput("");
      setDateTimeInput("");
      setSdrSearch("");
      if (user) updateField("closerName", user.name);
    } catch (err) {
      console.error("Webhook submit error:", err);
      toast.error("Erro ao enviar RR. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }, [user, formData, leads, leadNumberInput, lookupResult, sdrList, productList, leadEtapas, lostOutcomes, clearCloserForm, clearLeads, clearLookup, updateField]);

  const handleSubmitRR = useCallback(() => {
    if (lookupStatus !== "found") {
      toast.error("Busque e valide a Lead antes de enviar.");
      setOpenSections((prev) => (prev.includes("section-0") ? prev : [...prev, "section-0"]));
      return;
    }

    const closerValid = validateAll();
    if (!closerValid) {
      const sectionsToOpen: string[] = [];
      if (closerErrors.closerName || closerErrors.meetingDate || closerErrors.sdrId) sectionsToOpen.push("section-1");
      if (closerErrors.didClose || closerErrors.leadStage || closerErrors.confidence || closerErrors.lostReasonId) sectionsToOpen.push("section-2");
      if (closerErrors.alignedExpectations || closerErrors.confirmedBant || closerErrors.hitDecisionMakers || closerErrors.productSolvesPain)
        sectionsToOpen.push("section-3");
      setOpenSections((prev) => Array.from(new Set([...prev, ...sectionsToOpen])));
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    if (formData.meetingDate) {
      const meetDate = new Date(formData.meetingDate);
      if (formData.meetingTime) {
        const [hh, mm] = formData.meetingTime.split(":").map(Number);
        meetDate.setHours(hh, mm, 0, 0);
      }
      if (meetDate > new Date()) {
        toast.error("A data e hora da reunião não podem ser futuras.");
        setOpenSections((prev) => Array.from(new Set([...prev, "section-1"])));
        return;
      }
    }

    if (leads.length === 0) {
      setNoLeadsStep(1);
      return;
    }

    const leadsValid = validateLeads();
    if (!leadsValid) {
      setOpenSections((prev) => Array.from(new Set([...prev, "section-6"])));
      toast.error("Existe indicação com campos obrigatórios não preenchidos. Preencha ou remova a indicação para prosseguir.");
      return;
    }

    doSubmit();
  }, [lookupStatus, validateAll, validateLeads, closerErrors, leads.length, doSubmit, formData.meetingDate, formData.meetingTime]);

  // Date picker state
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const selectedDate = formData.meetingDate ? new Date(formData.meetingDate) : undefined;

  // SDR search state
  const [sdrSearch, setSdrSearch] = useState("");
  const [sdrDropdownOpen, setSdrDropdownOpen] = useState(false);

  const filteredSdrs = sdrList.filter((s) => s.name.toLowerCase().includes(sdrSearch.toLowerCase()));
  const selectedSdr = sdrList.find((s) => s.id === formData.sdrId);

  const dateTimeDisplay = (() => {
    if (!formData.meetingDate) return "";
    const d = new Date(formData.meetingDate);
    const datePart = format(d, "dd/MM/yyyy", { locale: ptBR });
    const timePart = formData.meetingTime || "";
    return timePart ? `${datePart} ${timePart}` : datePart;
  })();

  const [dateTimeInput, setDateTimeInput] = useState(dateTimeDisplay);
  const dateTimeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!dateTimeInputRef.current || dateTimeInputRef.current !== document.activeElement) {
      setDateTimeInput(dateTimeDisplay);
    }
  }, [dateTimeDisplay]);

  const parseDateTimeInput = useCallback(
    (raw: string) => {
      const normalized = normalizeDateTime(raw.trim());
      const match = normalized.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
      if (match) {
        const [, dd, mm, yyyy, hh, min] = match;
        const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
        if (!isNaN(d.getTime())) {
          const fullDate = new Date(Number(yyyy), Number(mm) - 1, Number(dd), hh ? Number(hh) : 0, min ? Number(min) : 0);
          if (fullDate > new Date()) {
            toast.error("A data e hora da reunião não podem ser futuras.");
            return;
          }
          updateField("meetingDate", d.toISOString());
          if (hh && min) {
            updateField("meetingTime", `${hh}:${min}`);
          }
        }
      }
    },
    [updateField],
  );

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minuteOptions = Array.from({ length: 60 }, (_, i) => i);

  const currentHour = formData.meetingTime ? parseInt(formData.meetingTime.split(":")[0], 10) : -1;
  const currentMinute = formData.meetingTime ? parseInt(formData.meetingTime.split(":")[1], 10) : -1;

  return (
    <div className="flex-1 overflow-auto pb-24">
      <div className="mx-auto max-w-3xl px-4 pt-6">
        {/* Header with history link */}
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-lg font-bold text-foreground">Reunião Realizada</h1>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1.5 rounded-lg border border-input bg-secondary px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Clock className="h-3.5 w-3.5" /> Histórico <ChevronDown className="h-3 w-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate("/reuniao-realizada/history")}>
                Histórico de RRs
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/reuniao-realizada/history-indicacao")}>
                Histórico de Indicações
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Accordion type="multiple" value={openSections} onValueChange={setOpenSections}>
          {/* Section 0: Dados da Lead */}
          <AccordionItem value="section-0" className="mb-4 rounded-xl border border-border bg-card overflow-hidden">
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">1</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Dados da Lead</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <SectionLabel>Número da Lead (Nutshell ID)</SectionLabel>
                  <div className="flex gap-2">
                    <input
                      className={fieldClass}
                      placeholder="Ex: 12345"
                      value={leadNumberInput}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "");
                        setLeadNumberInput(v);
                        if (!v) { clearLookup(); updateField("leadNumber", ""); }
                      }}
                      onKeyDown={(e) => { if (e.key === "Enter" && leadNumberInput) lookupSearch(leadNumberInput); }}
                      inputMode="numeric"
                    />
                    <button
                      type="button"
                      disabled={!leadNumberInput || lookupStatus === "searching"}
                      onClick={() => lookupSearch(leadNumberInput)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-secondary text-muted-foreground hover:border-primary/50 hover:text-foreground transition-all duration-200 disabled:opacity-50"
                    >
                      {lookupStatus === "searching" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    </button>
                  </div>
                  {lookupStatus === "not-found" && (
                    <Badge className="mt-2 bg-destructive/20 text-destructive border-destructive/30">Lead não encontrada</Badge>
                  )}
                </div>
                <div>
                  <SectionLabel>Nome da Lead</SectionLabel>
                  <input className={`${fieldClass} opacity-60 cursor-not-allowed`} value={lookupStatus === "found" && lookupResult ? lookupResult.cliente : ""} placeholder="—" readOnly disabled />
                </div>
                <div>
                  <SectionLabel>Empresa da Lead</SectionLabel>
                  <input className={`${fieldClass} opacity-60 cursor-not-allowed`} value={lookupStatus === "found" && lookupResult ? lookupResult.empresa : ""} placeholder="—" readOnly disabled />
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Section 1: Informações Básicas */}
          <AccordionItem value="section-1" className={cn("mb-4 rounded-xl border border-border bg-card overflow-visible", sectionsLocked && "opacity-50 pointer-events-none")}>
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">2</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Informações Básicas</span>
                {sectionsLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
                <SectionErrorBadge hasErrors={!!(closerErrors.closerName || closerErrors.meetingDate || closerErrors.sdrId)} />
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6 overflow-visible">
              <div className="grid gap-4 sm:grid-cols-2 overflow-visible">
                <div>
                  <SectionLabel>Closer Responsável *</SectionLabel>
                  <input className={`${fieldClass} opacity-60 cursor-not-allowed`} value={formData.closerName} readOnly disabled />
                </div>
                <div>
                  <SectionLabel>SDR que Agendou *</SectionLabel>
                  <Popover open={sdrDropdownOpen} onOpenChange={setSdrDropdownOpen}>
                    <PopoverTrigger asChild>
                      <button type="button" className={cn(fieldClass, "flex items-center justify-between text-left", !selectedSdr && "text-muted-foreground")} disabled={isLoadingSdrList}>
                        <span className="truncate">{isLoadingSdrList ? "Carregando SDRs..." : selectedSdr?.name || "Buscar SDR..."}</span>
                        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" sideOffset={4}>
                      <div className="p-2 border-b border-border">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <input
                            className="h-9 w-full rounded-md bg-secondary pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none"
                            placeholder="Buscar SDR..."
                            value={sdrSearch}
                            onChange={(e) => setSdrSearch(e.target.value)}
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="max-h-72 overflow-auto p-1">
                        {filteredSdrs.length > 0 ? filteredSdrs.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            className={cn("w-full px-3 py-2 text-left text-sm rounded-md transition-colors hover:bg-accent", formData.sdrId === s.id && "bg-accent font-medium")}
                            onClick={() => { updateField("sdrId", s.id); setSdrSearch(""); setSdrDropdownOpen(false); }}
                          >
                            {s.name}
                          </button>
                        )) : (
                          <div className="px-3 py-4 text-sm text-muted-foreground text-center">Nenhum SDR encontrado</div>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                  <FieldError msg={closerErrors.sdrId} />
                </div>
                <div className="sm:col-span-2">
                  <SectionLabel>Data e Hora da Reunião *</SectionLabel>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        ref={dateTimeInputRef}
                        className={`${fieldClass} pl-10`}
                        placeholder="dd/mm/aaaa hh:mm"
                        value={dateTimeInput}
                        onChange={(e) => setDateTimeInput(formatDateTimeMask(e.target.value))}
                        onBlur={(e) => parseDateTimeInput(e.target.value)}
                      />
                    </div>
                    <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                      <PopoverTrigger asChild>
                        <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-secondary text-muted-foreground hover:border-primary/50 hover:text-foreground transition-all duration-200">
                          <CalendarIcon className="h-4 w-4" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="end" side="bottom" sideOffset={8} collisionPadding={16} avoidCollisions>
                        <div className="flex">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(d) => updateField("meetingDate", d ? d.toISOString() : "")}
                            disabled={(date) => date > new Date()}
                            locale={ptBR}
                            initialFocus
                            className={cn("p-3 pointer-events-auto")}
                          />
                          <div className="flex border-l border-border">
                            <div className="flex flex-col">
                              <div className="px-3 py-2 text-xs font-semibold text-muted-foreground text-center border-b border-border">HR</div>
                              <div className="h-[280px] overflow-auto px-1 py-1 scrollbar-thin">
                                {hours.map((h) => (
                                  <button key={h} type="button" onClick={() => { const min = currentMinute >= 0 ? String(currentMinute).padStart(2, "0") : "00"; updateField("meetingTime", `${String(h).padStart(2, "0")}:${min}`); }}
                                    className={cn("flex h-9 w-12 items-center justify-center rounded-lg text-sm transition-colors", currentHour === h ? "bg-primary text-primary-foreground font-semibold" : "text-foreground hover:bg-accent")}
                                  >
                                    {String(h).padStart(2, "0")}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="flex flex-col border-l border-border">
                              <div className="px-3 py-2 text-xs font-semibold text-muted-foreground text-center border-b border-border">MIN</div>
                              <div className="h-[280px] overflow-auto px-1 py-1 scrollbar-thin">
                                {minuteOptions.map((m) => (
                                  <button key={m} type="button" onClick={() => { const hr = currentHour >= 0 ? String(currentHour).padStart(2, "0") : "08"; updateField("meetingTime", `${hr}:${String(m).padStart(2, "0")}`); }}
                                    className={cn("flex h-9 w-12 items-center justify-center rounded-lg text-sm transition-colors", currentMinute === m ? "bg-primary text-primary-foreground font-semibold" : "text-foreground hover:bg-accent")}
                                  >
                                    {String(m).padStart(2, "0")}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <FieldError msg={closerErrors.meetingDate} />
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Section 2: Avaliação Inicial */}
          <AccordionItem value="section-2" className={cn("mb-4 rounded-xl border border-border bg-card overflow-hidden", sectionsLocked && "opacity-50 pointer-events-none")}>
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">3</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Avaliação Inicial</span>
                {sectionsLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
                <SectionErrorBadge hasErrors={!!(closerErrors.didClose || closerErrors.leadStage || closerErrors.confidence || closerErrors.lostReasonId)} />
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              <div className="space-y-5">
                <div>
                  <SectionLabel>Fechou? *</SectionLabel>
                  <YesNoRadio
                    value={formData.didClose}
                    onChange={(v) => {
                      updateField("didClose", v);
                      if (v === "sim") {
                        const vaiFechar = leadEtapas.find((s) => s.nome.toLowerCase().includes("vai fechar"));
                        if (vaiFechar) updateField("leadStage", vaiFechar.nome);
                      } else if (v === "nao") {
                        updateField("leadStage", "");
                      }
                    }}
                    name="didClose"
                  />
                  <FieldError msg={closerErrors.didClose} />
                </div>
                <div>
                  <SectionLabel>Confiança do Closer (1–5) *</SectionLabel>
                  <ConfidenceScale value={formData.confidence} onChange={(v) => updateField("confidence", v)} />
                  <FieldError msg={closerErrors.confidence} />
                </div>
                <div>
                  <SectionLabel>Stage da Lead *</SectionLabel>
                  <Select
                    value={formData.leadStage}
                    onValueChange={(v) => updateField("leadStage", v)}
                    disabled={formData.didClose === "sim"}
                  >
                    <SelectTrigger className="h-11 rounded-xl border-input bg-secondary text-foreground hover:border-primary/50 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed">
                      <SelectValue placeholder="Selecionar stage" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {leadEtapas.map((s) => (
                        <SelectItem key={s.id} value={s.nome}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formData.didClose === "sim" && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Stage travado em "Vai fechar" porque você marcou "Sim" em Fechou?.
                    </p>
                  )}
                  <FieldError msg={closerErrors.leadStage} />
                </div>

                {showLostFields && (
                  <>
                    <div>
                      <SectionLabel>📝 Descrição do Lost (opcional)</SectionLabel>
                      <Textarea
                        value={formData.lostDescription}
                        onChange={(e) => updateField("lostDescription", e.target.value)}
                        placeholder="Conte rapidamente o contexto do lost (opcional)"
                        className="min-h-[88px] rounded-xl border-input bg-secondary text-foreground placeholder:text-muted-foreground hover:border-primary/50 focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-200"
                      />
                    </div>
                    <div>
                      <SectionLabel>🚫 Motivo do Lost *</SectionLabel>
                      <Select
                        value={formData.lostReasonId}
                        onValueChange={(v) => updateField("lostReasonId", v)}
                      >
                        <SelectTrigger className="h-11 rounded-xl border-input bg-secondary text-foreground hover:border-primary/50 transition-all duration-200">
                          <SelectValue
                            placeholder={isLoadingLostOutcomes ? "Carregando motivos..." : "Selecionar motivo"}
                          />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          {lostOutcomes.map((o) => (
                            <SelectItem key={o.id} value={String(o.id)}>{o.nome}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError msg={closerErrors.lostReasonId} />
                    </div>
                  </>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Section 3: Processo de Vendas */}
          <AccordionItem value="section-3" className={cn("mb-4 rounded-xl border border-border bg-card overflow-hidden", sectionsLocked && "opacity-50 pointer-events-none")}>
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">4</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Processo de Vendas</span>
                {sectionsLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
                <SectionErrorBadge hasErrors={!!(closerErrors.alignedExpectations || closerErrors.confirmedBant || closerErrors.hitDecisionMakers || closerErrors.productSolvesPain)} />
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              <div className="space-y-5">
                <div>
                  <SectionLabel>Fez o alinhamento de expectativa no final da Call? *</SectionLabel>
                  <YesNoRadio value={formData.alignedExpectations} onChange={(v) => updateField("alignedExpectations", v)} name="aligned" />
                  <FieldError msg={closerErrors.alignedExpectations} />
                </div>
                <div>
                  <SectionLabel>Você confirmou as informações do BANT? *</SectionLabel>
                  <YesNoRadio value={formData.confirmedBant} onChange={(v) => updateField("confirmedBant", v)} name="bant" />
                  <FieldError msg={closerErrors.confirmedBant} />
                </div>
                <div>
                  <SectionLabel>Bateu os tomadores de decisão? *</SectionLabel>
                  <YesNoRadio value={formData.hitDecisionMakers} onChange={(v) => updateField("hitDecisionMakers", v)} name="decision" />
                  <FieldError msg={closerErrors.hitDecisionMakers} />
                </div>
                <div>
                  <SectionLabel>Cliente disse que o produto soluciona a dor dele? *</SectionLabel>
                  <Select value={formData.productSolvesPain} onValueChange={(v) => updateField("productSolvesPain", v)}>
                    <SelectTrigger className="h-11 rounded-xl border-input bg-secondary text-foreground hover:border-primary/50 transition-all duration-200">
                      <SelectValue placeholder="Selecionar" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {PAIN_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError msg={closerErrors.productSolvesPain} />
                </div>
                <div>
                  <SectionLabel>Detalhes</SectionLabel>
                  <Textarea
                    className="min-h-[80px] rounded-xl border-input bg-secondary text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary hover:border-primary/50 transition-all duration-200"
                    placeholder="Detalhes adicionais sobre o processo de vendas..."
                    value={formData.salesDetails}
                    onChange={(e) => updateField("salesDetails", e.target.value)}
                  />
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Section 4: Proposta Comercial */}
          <AccordionItem value="section-4" className={cn("mb-4 rounded-xl border border-border bg-card overflow-hidden", sectionsLocked && "opacity-50 pointer-events-none")}>
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">5</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Proposta Comercial</span>
                {sectionsLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              <div className="space-y-5">
                <div>
                  <SectionLabel>Proposta Apresentada</SectionLabel>
                  <Textarea
                    className="min-h-[80px] rounded-xl border-input bg-secondary text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary hover:border-primary/50 transition-all duration-200"
                    placeholder="Condições especiais, parcelamento, etc."
                    value={formData.proposalPresented}
                    onChange={(e) => updateField("proposalPresented", e.target.value)}
                  />
                </div>
                <div>
                  <SectionLabel>Valor da Proposta</SectionLabel>
                  <input
                    className={fieldClass}
                    placeholder="R$ 0,00"
                    value={formData.proposalValue ? formatCurrency(formData.proposalValue) : ""}
                    onChange={(e) => updateField("proposalValue", e.target.value.replace(/\D/g, ""))}
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <SectionLabel>Produto</SectionLabel>
                  <Select value={formData.product} onValueChange={(v) => updateField("product", v)}>
                    <SelectTrigger className="h-11 rounded-xl border-input bg-secondary text-foreground hover:border-primary/50 transition-all duration-200">
                      <SelectValue placeholder="Selecionar produto" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {productList.map((p) => (
                        <SelectItem key={p.id} value={p.nome}>{p.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Section 5: Follow-up */}
          <AccordionItem value="section-5" className={cn("mb-4 rounded-xl border border-border bg-card overflow-hidden", sectionsLocked && "opacity-50 pointer-events-none")}>
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">6</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Follow-up e Próximos Passos</span>
                {sectionsLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              <div className="space-y-5">
                <div>
                  <SectionLabel>Mini briefing para lembrar do cliente</SectionLabel>
                  <Textarea
                    className="min-h-[80px] rounded-xl border-input bg-secondary text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary hover:border-primary/50 transition-all duration-200"
                    placeholder="Informações chave sobre o cliente..."
                    value={formData.miniBriefing}
                    onChange={(e) => updateField("miniBriefing", e.target.value)}
                  />
                </div>
                <div>
                  <SectionLabel>Marcou Retorno?</SectionLabel>
                  <YesNoRadio
                    value={formData.scheduledReturn}
                    onChange={(v) => { updateField("scheduledReturn", v); if (v !== "sim") { updateField("returnDate", ""); updateField("objection", ""); } }}
                    name="return"
                  />
                  {formData.scheduledReturn === "sim" && (
                    <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      <div>
                        <SectionLabel>Qual foi a objeção para ter virado retorno?</SectionLabel>
                        <Textarea
                          className="min-h-[80px] rounded-xl border-input bg-secondary text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary hover:border-primary/50 transition-all duration-200"
                          placeholder="Descreva a objeção principal..."
                          value={formData.objection}
                          onChange={(e) => updateField("objection", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <SectionLabel>Data e Hora do Retorno</SectionLabel>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              className={`${fieldClass} pl-10`}
                              placeholder="dd/mm/yyyy hh:mm"
                              value={formData.returnDate}
                              onChange={(e) => updateField("returnDate", formatDateTimeMask(e.target.value))}
                              onBlur={(e) => {
                                const normalized = normalizeDateTime(e.target.value.trim());
                                if (normalized !== e.target.value) updateField("returnDate", normalized);
                                const val = normalizeDateTime(e.target.value.trim());
                                if (val.length >= 10 && formData.meetingDate) {
                                  const [rd, rm, ry] = val.slice(0, 10).split("/").map(Number);
                                  const retDate = new Date(ry, rm - 1, rd);
                                  const meetDate = new Date(formData.meetingDate);
                                  meetDate.setHours(0, 0, 0, 0);
                                  if (retDate < meetDate) {
                                    toast.error("A data de retorno não pode ser anterior à data da reunião.");
                                    updateField("returnDate", "");
                                  }
                                }
                              }}
                              maxLength={16}
                            />
                          </div>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-secondary text-muted-foreground hover:border-primary/50 hover:text-foreground transition-all duration-200">
                                <CalendarIcon className="h-4 w-4" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="end" side="bottom" sideOffset={8} collisionPadding={16} avoidCollisions>
                              {(() => {
                                const returnSelectedDate = (() => {
                                  if (!formData.returnDate || formData.returnDate.length < 10) return undefined;
                                  const [d, m, y] = formData.returnDate.slice(0, 10).split("/").map(Number);
                                  const dt = new Date(y, m - 1, d);
                                  return isNaN(dt.getTime()) ? undefined : dt;
                                })();
                                const returnHour = formData.returnDate && formData.returnDate.length >= 13 ? parseInt(formData.returnDate.slice(11, 13), 10) : -1;
                                const returnMinute = formData.returnDate && formData.returnDate.length >= 16 ? parseInt(formData.returnDate.slice(14, 16), 10) : -1;
                                return (
                                  <div className="flex">
                                    <Calendar
                                      mode="single"
                                      selected={returnSelectedDate}
                                      onSelect={(d) => {
                                        if (!d) return;
                                        const dd = String(d.getDate()).padStart(2, "0");
                                        const mm = String(d.getMonth() + 1).padStart(2, "0");
                                        const yyyy = d.getFullYear();
                                        const currentTime = formData.returnDate.length >= 16 ? formData.returnDate.slice(11, 16) : "10:00";
                                        updateField("returnDate", `${dd}/${mm}/${yyyy} ${currentTime}`);
                                      }}
                                      disabled={(date) => {
                                        if (formData.meetingDate) {
                                          const meetDate = new Date(formData.meetingDate);
                                          meetDate.setHours(0, 0, 0, 0);
                                          if (date < meetDate) return true;
                                        }
                                        return false;
                                      }}
                                      locale={ptBR}
                                      initialFocus
                                      className={cn("p-3 pointer-events-auto")}
                                    />
                                    <div className="flex border-l border-border">
                                      <div className="flex flex-col">
                                        <div className="px-3 py-2 text-xs font-semibold text-muted-foreground text-center border-b border-border">HR</div>
                                        <div className="h-[280px] overflow-auto px-1 py-1 scrollbar-thin">
                                          {hours.map((h) => (
                                            <button key={h} type="button" onClick={() => {
                                              if (!formData.returnDate || formData.returnDate.length < 10) {
                                                const today = new Date();
                                                const dd = String(today.getDate()).padStart(2, "0");
                                                const mm = String(today.getMonth() + 1).padStart(2, "0");
                                                const yyyy = today.getFullYear();
                                                updateField("returnDate", `${dd}/${mm}/${yyyy} ${String(h).padStart(2, "0")}:${returnMinute >= 0 ? String(returnMinute).padStart(2, "0") : "00"}`);
                                              } else {
                                                const datePart = formData.returnDate.slice(0, 10);
                                                const min = returnMinute >= 0 ? String(returnMinute).padStart(2, "0") : "00";
                                                updateField("returnDate", `${datePart} ${String(h).padStart(2, "0")}:${min}`);
                                              }
                                            }}
                                              className={cn("flex h-9 w-12 items-center justify-center rounded-lg text-sm transition-colors", returnHour === h ? "bg-primary text-primary-foreground font-semibold" : "text-foreground hover:bg-accent")}
                                            >
                                              {String(h).padStart(2, "0")}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                      <div className="flex flex-col border-l border-border">
                                        <div className="px-3 py-2 text-xs font-semibold text-muted-foreground text-center border-b border-border">MIN</div>
                                        <div className="h-[280px] overflow-auto px-1 py-1 scrollbar-thin">
                                          {minuteOptions.map((m) => (
                                            <button key={m} type="button" onClick={() => {
                                              if (!formData.returnDate || formData.returnDate.length < 10) {
                                                const today = new Date();
                                                const dd = String(today.getDate()).padStart(2, "0");
                                                const mm2 = String(today.getMonth() + 1).padStart(2, "0");
                                                const yyyy = today.getFullYear();
                                                updateField("returnDate", `${dd}/${mm2}/${yyyy} ${returnHour >= 0 ? String(returnHour).padStart(2, "0") : "10"}:${String(m).padStart(2, "0")}`);
                                              } else {
                                                const datePart = formData.returnDate.slice(0, 10);
                                                const hr = returnHour >= 0 ? String(returnHour).padStart(2, "0") : "10";
                                                updateField("returnDate", `${datePart} ${hr}:${String(m).padStart(2, "0")}`);
                                              }
                                            }}
                                              className={cn("flex h-9 w-12 items-center justify-center rounded-lg text-sm transition-colors", returnMinute === m ? "bg-primary text-primary-foreground font-semibold" : "text-foreground hover:bg-accent")}
                                            >
                                              {String(m).padStart(2, "0")}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="flex gap-2 mt-2">
                          {[
                            { label: "Hoje", days: 0 },
                            { label: "Amanhã", days: 1 },
                            { label: "Em 2 dias", days: 2 },
                          ].map(({ label, days }) => (
                            <button
                              key={days}
                              type="button"
                              onClick={() => {
                                const d = new Date();
                                d.setDate(d.getDate() + days);
                                const dd = String(d.getDate()).padStart(2, "0");
                                const mm = String(d.getMonth() + 1).padStart(2, "0");
                                const yyyy = d.getFullYear();
                                updateField("returnDate", `${dd}/${mm}/${yyyy} 10:00`);
                              }}
                              className="rounded-lg border border-input bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:border-primary/50 hover:text-foreground"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Section 6: Indicações */}
          <AccordionItem value="section-6" className={cn("mb-4 rounded-xl border border-border bg-card overflow-hidden", sectionsLocked && "opacity-50 pointer-events-none")}>
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">7</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-foreground">Indicações ({leads.length})</span>
                {sectionsLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              {leads.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-8 text-muted-foreground">
                  <p className="text-sm">Nenhuma indicação adicionada</p>
                  <button type="button" onClick={() => addLead()} className="flex items-center gap-2 rounded-xl border border-dashed border-primary/40 px-6 py-3 text-sm font-semibold text-primary transition-all duration-200 hover:bg-primary/5 hover:scale-[1.01]">
                    <Plus className="h-4 w-4" /> Adicionar Lead
                  </button>
                </div>
              ) : (
                <>
                  <Accordion type="multiple" value={openLeadItems} onValueChange={setOpenLeadItems}>
                    {leads.map((lead, i) => (
                      <LeadBlock
                        key={lead.id}
                        lead={lead}
                        index={i}
                        errors={errors.leads?.[lead.id]}
                        onUpdate={(field, value) => updateLead(lead.id, field, value)}
                        onClear={() => clearLead(lead.id)}
                        onRemove={() => removeLead(lead.id)}
                        className={newLeadId === lead.id ? "animate-bounce-in" : ""}
                      />
                    ))}
                  </Accordion>
                  <button type="button" onClick={() => addLead()} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 py-3 text-sm font-semibold text-primary transition-all duration-200 hover:bg-primary/5 hover:scale-[1.01]">
                    <Plus className="h-4 w-4" /> Adicionar Lead
                  </button>
                </>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Submit Button */}
        <button
          type="button"
          onClick={handleSubmitRR}
          disabled={sectionsLocked || isSubmitting}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-200 hover:-translate-y-[1px] hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50 disabled:pointer-events-none"
        >
          {isSubmitting ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Enviando...</>
          ) : (
            <><Send className="h-4 w-4" /> Enviar RR</>
          )}
        </button>

        {/* Double custody AlertDialog for no leads */}
        <AlertDialog open={noLeadsStep > 0} onOpenChange={(open) => { if (!open) setNoLeadsStep(0); }}>
          <AlertDialogContent className="bg-card border-border">
            <AlertDialogHeader>
              <div className="flex items-center gap-3">
                {noLeadsStep === 1 ? (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                  </div>
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/15">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                  </div>
                )}
                <AlertDialogTitle className="text-foreground">
                  {noLeadsStep === 1 ? "Nenhuma indicação" : "Atenção: Flag"}
                </AlertDialogTitle>
              </div>
              <AlertDialogDescription className="mt-2">
                {noLeadsStep === 1
                  ? "Você não adicionou nenhuma indicação. Deseja continuar?"
                  : "A meta atual de indicações são 4 por dia. Tem certeza que vai prosseguir com essa RR sem indicações?"}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-border" onClick={() => setNoLeadsStep(0)}>Cancelar</AlertDialogCancel>
              {noLeadsStep === 1 ? (
                <AlertDialogAction onClick={(e) => { e.preventDefault(); setNoLeadsStep(2); }} className="bg-primary text-primary-foreground hover:bg-primary/90">Continuar</AlertDialogAction>
              ) : (
                <AlertDialogAction onClick={() => doSubmit()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Enviar mesmo assim</AlertDialogAction>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Floating scroll-up */}
      {showScrollTop && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all duration-200 hover:scale-110"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
