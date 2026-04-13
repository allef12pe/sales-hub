import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const PERMISSION_CATALOG = [
  { group: "Leads", items: [
    { key: "lead.ver", label: "Ver leads" },
    { key: "lead.criar", label: "Criar leads" },
    { key: "lead.editar", label: "Editar leads" },
    { key: "lead.deletar", label: "Deletar leads" },
  ]},
  { group: "Reuniões", items: [
    { key: "reuniao.ver", label: "Ver reuniões" },
    { key: "reuniao.marcar", label: "Marcar reunião" },
    { key: "reuniao.editar", label: "Editar reunião" },
    { key: "reuniao.cancelar", label: "Cancelar reunião" },
    { key: "reuniao.confirmar", label: "Confirmar reunião realizada" },
    { key: "reuniao.noshow", label: "Marcar no-show" },
    { key: "reuniao.receber", label: "Receber reuniões" },
    { key: "agenda.ver", label: "Ver agenda" },
    { key: "agenda.editar", label: "Editar agenda" },
  ]},
  { group: "Comercial", items: [
    { key: "won.lancar", label: "Lançar won" },
    { key: "won.editar", label: "Editar won" },
    { key: "won.deletar", label: "Deletar won" },
  ]},
  { group: "Dashboards", items: [
    { key: "dashboard.marketing", label: "Dashboard de Marketing" },
    { key: "dashboard.atendimento", label: "Dashboard de Atendimento" },
    { key: "dashboard.leads", label: "Dashboard de Leads" },
    { key: "dashboard.individual", label: "Dashboard Individual" },
  ]},
  { group: "Administração", items: [
    { key: "segmento.criar", label: "Criar segmentos" },
    { key: "segmento.editar", label: "Editar segmentos" },
    { key: "segmento.deletar", label: "Deletar segmentos" },
    { key: "usuario.editar", label: "Editar usuários" },
    { key: "usuario.deletar", label: "Deletar usuários" },
  ]},
];

type EntityType = "time" | "role";

const SCOPE_OPTIONS = [
  { value: "proprio", label: "Próprio" },
  { value: "todos", label: "Todos" },
  { value: "personalizado", label: "Personalizado" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: EntityType;
  entityId: number;
  entityName: string;
}

export default function DefaultPermissoesModal({ open, onOpenChange, entityType, entityId, entityName }: Props) {
  const qc = useQueryClient();
  const [permissions, setPermissions] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const queryKey = ["default-permissions", entityType, entityId];

  const { data: existingPerms, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_default_permissions_by_entity" as any, {
        p_entity_type: entityType,
        p_entity_id: entityId,
      });
      if (error) throw error;
      return (data as any[]) ?? [];
    },
    enabled: open && entityId > 0,
  });

  useEffect(() => {
    if (!existingPerms) return;
    const map: Record<string, string> = {};
    existingPerms.forEach((p: any) => {
      map[p.permissao] = p.escopo || "todos";
    });
    setPermissions(map);
  }, [existingPerms]);

  const handleScopeChange = (permKey: string, value: string) => {
    setPermissions(prev => {
      const updated = { ...prev };
      if (value === "__none__") {
        delete updated[permKey];
      } else {
        updated[permKey] = value;
      }
      return updated;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const permsArray = Object.entries(permissions).map(([permissao, escopo]) => ({
        permissao,
        escopo,
      }));
      await supabase.rpc("set_default_permissions" as any, {
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_permissions: permsArray,
      });
      toast.success("Permissões salvas!");
      qc.invalidateQueries({ queryKey });
      qc.invalidateQueries({ queryKey: ["user-permissions"] });
      onOpenChange(false);
    } catch (e: any) {
      toast.error("Erro ao salvar permissões: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const titleMap = { time: "Time", role: "Função" };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Permissões Padrão — {titleMap[entityType]}: {entityName}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 max-h-[60vh] pr-2">
          {isLoading ? (
            <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
          ) : (
            <div className="space-y-6">
              {PERMISSION_CATALOG.map(group => (
                <div key={group.group}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">{group.group}</h3>
                  <div className="space-y-2">
                    {group.items.map(item => {
                      const currentScope = permissions[item.key] || "__none__";
                      return (
                        <div key={item.key} className="flex items-center gap-3 py-1.5 px-2 rounded-md hover:bg-muted/30">
                          <span className="text-sm flex-1 min-w-0">{item.label}</span>
                          <Select value={currentScope} onValueChange={v => handleScopeChange(item.key, v)}>
                            <SelectTrigger className="w-44 h-8 text-xs">
                              <SelectValue placeholder="Não definido" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">
                                <span className="text-muted-foreground">Não definido</span>
                              </SelectItem>
                              {SCOPE_OPTIONS.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
