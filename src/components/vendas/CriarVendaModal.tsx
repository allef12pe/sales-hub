import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useProdutos } from "@/hooks/useAdminCrud";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Search, Loader2, Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

interface Pagamento {
  forma_pagamento: "boleto" | "cartao_credito";
  valor: string;
  parcelas: number;
  sinal: boolean;
  link_gerado: string;
}

interface LeadSearchItem {
  id: number;
  nome: string | null;
  empresa: string | null;
  lead_number: number;
}

interface ProdutoItem {
  id: number;
  nome: string;
  valor_base: number | null;
}

function useLeadSearch(search: string, analyticsId: number | null) {
  return useQuery({
    queryKey: ["lead-search-venda", search, analyticsId],
    queryFn: async () => {
      if (!search || search.length < 2 || !analyticsId) return [];
      const { data, error } = await supabase.rpc("get_leads_paginated", {
        p_usuario_id: analyticsId,
        p_limit: 10,
        p_offset: 0,
        p_search: search,
      } as never);
      if (error) throw error;
      return ((data ?? []) as unknown as LeadSearchItem[]) ?? [];
    },
    enabled: search.length >= 2 && !!analyticsId,
    staleTime: 30_000,
  });
}

const emptyPagamento = (): Pagamento => ({
  forma_pagamento: "boleto",
  valor: "",
  parcelas: 1,
  sinal: false,
  link_gerado: "nao solicitado",
});

export default function CriarVendaModal({ open, onClose, onCreated }: Props) {
  const { user } = useAuth();
  const { data: produtos, isLoading: produtosLoading } = useProdutos();

  const [leadSearch, setLeadSearch] = useState("");
  const [leadOpen, setLeadOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<{ id: number; nome: string; empresa: string | null; lead_number: number } | null>(null);

  const [produtoId, setProdutoId] = useState<string>("");
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([emptyPagamento()]);
  const [saving, setSaving] = useState(false);

  const totalPagamentos = useMemo(
    () => pagamentos.reduce((sum, pagamento) => sum + (Number(pagamento.valor) || 0), 0),
    [pagamentos],
  );

  const { data: leads, isLoading: leadsLoading } = useLeadSearch(leadSearch, user?.analyticsId ?? null);

  useEffect(() => {
    if (open) {
      setSelectedLead(null);
      setLeadSearch("");
      setProdutoId("");
      setPagamentos([emptyPagamento()]);
    }
  }, [open]);

  const updatePagamento = (index: number, field: keyof Pagamento, value: string | number | boolean) => {
    setPagamentos(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  };

  const addPagamento = () => setPagamentos(prev => [...prev, emptyPagamento()]);
  const removePagamento = (index: number) => setPagamentos(prev => prev.filter((_, i) => i !== index));

  const handleSubmit = async () => {
    if (!selectedLead || !produtoId) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    const invalidPag = pagamentos.some(p => !p.valor || Number(p.valor) <= 0);
    if (invalidPag) {
      toast.error("Preencha o valor de todos os pagamentos.");
      return;
    }

    setSaving(true);
    try {
      const pagPayload = pagamentos.map(p => ({
        forma_pagamento: p.forma_pagamento,
        valor: Number(p.valor),
        parcelas: p.forma_pagamento === "cartao_credito" ? p.parcelas : 1,
        sinal: p.sinal,
        link_gerado: p.link_gerado,
      }));

      const { error } = await supabase.rpc("insert_won_novo", {
        p_lead_id: selectedLead.id,
        p_lead_number: selectedLead.lead_number,
        p_produto_id: Number(produtoId),
        p_pagamentos: pagPayload,
      } as never);
      if (error) throw error;
      toast.success("Venda registrada com sucesso!");
      onCreated();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao registrar venda.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Venda</DialogTitle>
          <DialogDescription>Preencha os dados para registrar uma nova venda.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {/* Lead */}
          <div className="space-y-1.5">
            <Label>Lead</Label>
            <Popover open={leadOpen} onOpenChange={setLeadOpen} modal={true}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between h-9 text-sm font-normal">
                  {selectedLead
                    ? `${selectedLead.nome} - ${selectedLead.empresa ?? ""} (#${selectedLead.lead_number})`
                    : "Buscar lead..."}
                  <Search className="h-3.5 w-3.5 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[400px] p-0" align="start" sideOffset={4} collisionPadding={16}>
                <Command shouldFilter={false}>
                  <CommandInput placeholder="Nome, empresa, lead #..." value={leadSearch} onValueChange={setLeadSearch} />
                  <CommandList>
                    {leadsLoading && (
                      <div className="p-3 text-xs text-muted-foreground flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />Buscando...
                      </div>
                    )}
                    <CommandEmpty>{leadSearch.length < 2 ? "Digite pelo menos 2 caracteres" : "Nenhum lead encontrado"}</CommandEmpty>
                    {(leads ?? []).map((l) => (
                      <CommandItem
                        key={l.id}
                        value={`${l.nome}-${l.id}`}
                        onSelect={() => {
                          setSelectedLead({ id: l.id, nome: l.nome, empresa: l.empresa, lead_number: l.lead_number });
                          setLeadOpen(false);
                        }}
                      >
                        <div className="flex flex-col">
                          <span className="text-sm">{l.nome ?? "Sem nome"} <span className="text-muted-foreground text-xs">#{l.lead_number}</span></span>
                          <span className="text-xs text-muted-foreground">{l.empresa ?? "—"}</span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Produto */}
          <div className="space-y-1.5">
            <Label>Produto</Label>
            <Select value={produtoId} onValueChange={setProdutoId}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Selecionar produto..." />
              </SelectTrigger>
              <SelectContent>
                {((produtos ?? []) as ProdutoItem[]).map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.nome} {p.valor_base ? `(R$ ${Number(p.valor_base).toLocaleString("pt-BR")})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Pagamentos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Formas de pagamento</Label>
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={addPagamento}>
                <Plus className="h-3 w-3 mr-1" /> Adicionar
              </Button>
            </div>

            {pagamentos.map((pag, idx) => (
              <div key={idx} className="border border-border rounded-lg p-3 space-y-3 relative">
                {pagamentos.length > 1 && (
                  <button
                    type="button"
                    className="absolute top-2 right-2 text-muted-foreground hover:text-destructive transition-colors"
                    onClick={() => removePagamento(idx)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Forma</Label>
                    <Select
                      value={pag.forma_pagamento}
                      onValueChange={(v) => updatePagamento(idx, "forma_pagamento", v)}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="boleto">Boleto</SelectItem>
                        <SelectItem value="cartao_credito">Cartão de crédito</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Valor (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={pag.valor}
                      onChange={(e) => updatePagamento(idx, "valor", e.target.value)}
                      className="h-8 text-xs"
                      placeholder="0,00"
                    />
                  </div>
                </div>

                {pag.forma_pagamento === "cartao_credito" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Parcelas</Label>
                    <Input
                      type="number"
                      min="1"
                      max="24"
                      value={pag.parcelas}
                      onChange={(e) => updatePagamento(idx, "parcelas", Number(e.target.value))}
                      className="h-8 text-xs"
                    />
                  </div>
                )}

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={pag.sinal}
                      onCheckedChange={(v) => updatePagamento(idx, "sinal", v)}
                      className="scale-75"
                    />
                    <Label className="text-xs">Sinal</Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      checked={pag.link_gerado === "pendente"}
                      onCheckedChange={(v) => updatePagamento(idx, "link_gerado", v ? "pendente" : "nao solicitado")}
                      className="scale-75"
                    />
                    <Label className="text-xs">Gerar link</Label>
                  </div>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between rounded-md border border-border bg-muted/20 px-3 py-2">
              <span className="text-xs text-muted-foreground">Total da venda</span>
              <span className="text-sm font-semibold text-foreground">
                {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(totalPagamentos)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? "Salvando..." : "Registrar venda"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
