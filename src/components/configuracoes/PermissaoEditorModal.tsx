import { useState, useMemo, useEffect, useCallback } from "react";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAllUsuarios, useTimes, useRoles, useSegmentos } from "@/hooks/useAdminData";
import { usePermissoesByType, PermissaoRecord } from "@/hooks/usePermissoesByType";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  permissao: string;
  title: string;
}

interface UserPermState {
  enabled: boolean;
  segmentos: number[];
  times: number[];
  roles: number[];
}

export default function PermissaoEditorModal({ open, onOpenChange, permissao, title }: Props) {
  const { data: usuarios = [] } = useAllUsuarios();
  const { data: timesList = [] } = useTimes();
  const { data: rolesList = [] } = useRoles();
  const { data: segmentos = [] } = useSegmentos();
  const { data: existingPerms = [], isLoading: permsLoading } = usePermissoesByType(permissao, open);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [filterTime, setFilterTime] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [userPerms, setUserPerms] = useState<Record<number, UserPermState>>({});
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate state from DB when modal opens
  useEffect(() => {
    if (!open || permsLoading || hydrated) return;
    const state: Record<number, UserPermState> = {};
    existingPerms.forEach((p: PermissaoRecord) => {
      if (!state[p.usuario_id]) {
        state[p.usuario_id] = { enabled: true, segmentos: [], times: [], roles: [] };
      }
      if (p.segmento_id) state[p.usuario_id].segmentos.push(p.segmento_id);
      if (p.time_id) state[p.usuario_id].times.push(p.time_id);
      if (p.role_id) state[p.usuario_id].roles.push(p.role_id);
    });
    setUserPerms(state);
    setHydrated(true);
  }, [open, permsLoading, existingPerms, hydrated]);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setHydrated(false);
      setUserPerms({});
      setSearch("");
      setFilterTime("all");
      setFilterRole("all");
    }
  }, [open]);

  const activeUsuarios = useMemo(() => usuarios.filter(u => u.ativo), [usuarios]);

  const filteredUsuarios = useMemo(() => {
    let list = activeUsuarios;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(u => u.nome.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }
    if (filterRole !== "all") {
      const roleId = Number(filterRole);
      list = list.filter(u => u.role_id === roleId);
    }
    return list;
  }, [activeUsuarios, search, filterRole]);

  const getPermState = useCallback((userId: number): UserPermState => {
    return userPerms[userId] ?? { enabled: false, segmentos: [], times: [], roles: [] };
  }, [userPerms]);

  const toggleUser = (userId: number) => {
    setUserPerms(prev => ({
      ...prev,
      [userId]: { ...getPermState(userId), enabled: !getPermState(userId).enabled },
    }));
  };

  const toggleItem = (userId: number, field: "segmentos" | "times" | "roles", itemId: number) => {
    const current = getPermState(userId);
    const arr = current[field];
    const updated = arr.includes(itemId) ? arr.filter(id => id !== itemId) : [...arr, itemId];
    setUserPerms(prev => ({ ...prev, [userId]: { ...current, [field]: updated } }));
  };

  const toggleAllFiltered = (enable: boolean) => {
    setUserPerms(prev => {
      const next = { ...prev };
      filteredUsuarios.forEach(u => {
        next[u.id] = { ...(next[u.id] ?? { enabled: false, segmentos: [], times: [], roles: [] }), enabled: enable };
      });
      return next;
    });
  };

  const allFilteredEnabled = filteredUsuarios.length > 0 && filteredUsuarios.every(u => getPermState(u.id).enabled);

  const handleSave = async () => {
    setSaving(true);
    try {
      // 1. Get existing records IDs to delete removed ones
      const existingByUser: Record<number, PermissaoRecord[]> = {};
      existingPerms.forEach((p: PermissaoRecord) => {
        if (!existingByUser[p.usuario_id]) existingByUser[p.usuario_id] = [];
        existingByUser[p.usuario_id].push(p);
      });

      const toDelete: number[] = [];
      const toInsert: Array<{ usuario_id: number; segmento_id?: number; time_id?: number; role_id?: number; escopo: string }> = [];

      // Process all users that have any state
      const allUserIds = new Set([
        ...Object.keys(userPerms).map(Number),
        ...Object.keys(existingByUser).map(Number),
      ]);

      for (const userId of allUserIds) {
        const state = getPermState(userId);
        const existing = existingByUser[userId] ?? [];

        if (!state.enabled) {
          // Delete all existing records for this user
          existing.forEach(p => toDelete.push(p.id));
          continue;
        }

        // Build desired set of records
        const desired: Array<{ segmento_id?: number; time_id?: number; role_id?: number; escopo: string }> = [];

        state.segmentos.forEach(id => desired.push({ segmento_id: id, escopo: "segmento" }));
        state.times.forEach(id => desired.push({ time_id: id, escopo: "time" }));
        state.roles.forEach(id => desired.push({ role_id: id, escopo: "role" }));

        // If enabled but no specifics, add a "proprio" record
        if (desired.length === 0) {
          desired.push({ escopo: "proprio" });
        }

        // Find records to delete (existing but not in desired)
        existing.forEach(p => {
          const match = desired.find(d =>
            (d.segmento_id ?? null) === (p.segmento_id ?? null) &&
            (d.time_id ?? null) === (p.time_id ?? null) &&
            (d.role_id ?? null) === (p.role_id ?? null) &&
            d.escopo === p.escopo
          );
          if (!match) toDelete.push(p.id);
        });

        // Find records to insert (desired but not in existing)
        desired.forEach(d => {
          const match = existing.find(p =>
            (d.segmento_id ?? null) === (p.segmento_id ?? null) &&
            (d.time_id ?? null) === (p.time_id ?? null) &&
            (d.role_id ?? null) === (p.role_id ?? null) &&
            d.escopo === p.escopo
          );
          if (!match) toInsert.push({ usuario_id: userId, ...d });
        });
      }

      // Execute deletes
      for (const id of toDelete) {
        await supabase.rpc("delete_usuario_permissao", { p_id: id } as any);
      }

      // Execute inserts
      for (const item of toInsert) {
        await supabase.rpc("upsert_usuario_permissao", {
          p_usuario_id: item.usuario_id,
          p_permissao: permissao,
          p_escopo: item.escopo,
          p_relacao_tipo: "none",
          p_segmento_id: item.segmento_id ?? null,
          p_time_id: item.time_id ?? null,
          p_role_id: item.role_id ?? null,
        } as any);
      }

      queryClient.invalidateQueries({ queryKey: ["permissoes-by-type", permissao] });
      toast.success("Permissões salvas com sucesso!");
      onOpenChange(false);
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Erro ao salvar permissões.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setUserPerms({});
    setHydrated(false);
    onOpenChange(false);
  };

  const activeSegmentos = segmentos.filter(s => s.ativo);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-3">
          <DialogTitle className="text-base">{title}</DialogTitle>
        </DialogHeader>

        {/* Filters */}
        <div className="px-6 pb-3 space-y-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar usuário..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-40 h-9"><SelectValue placeholder="Função" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas funções</SelectItem>
                {rolesList.map(r => <SelectItem key={r.id} value={String(r.id)}>{r.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterTime} onValueChange={setFilterTime}>
              <SelectTrigger className="w-40 h-9"><SelectValue placeholder="Time" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos times</SelectItem>
                {timesList.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{filteredUsuarios.length} usuário(s)</p>
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => toggleAllFiltered(!allFilteredEnabled)}>
              {allFilteredEnabled ? "Desativar todos" : "Ativar todos"}
            </Button>
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-1">
          {permsLoading ? (
            <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
          ) : filteredUsuarios.map(u => {
            const state = getPermState(u.id);
            return (
              <div key={u.id} className="py-3 border-b border-border/50 last:border-0">
                <div className="flex items-center gap-3">
                  <Switch checked={state.enabled} onCheckedChange={() => toggleUser(u.id)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{u.nome}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.role_nome}</p>
                  </div>
                </div>
                {state.enabled && (
                  <div className="ml-14 mt-2 space-y-1.5">
                    {/* Segmentos */}
                    {activeSegmentos.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-muted-foreground w-16 shrink-0">Segmentos</span>
                        {activeSegmentos.map(seg => {
                          const selected = state.segmentos.includes(seg.id);
                          return (
                            <Badge key={seg.id} variant={selected ? "default" : "outline"}
                              className={cn("cursor-pointer text-[10px] px-1.5 py-0", selected ? "bg-primary text-primary-foreground hover:bg-primary/80" : "hover:bg-muted")}
                              onClick={() => toggleItem(u.id, "segmentos", seg.id)}>
                              {seg.nome}
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                    {/* Times */}
                    {timesList.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-muted-foreground w-16 shrink-0">Times</span>
                        {timesList.map(t => {
                          const selected = state.times.includes(t.id);
                          return (
                            <Badge key={t.id} variant={selected ? "default" : "outline"}
                              className={cn("cursor-pointer text-[10px] px-1.5 py-0", selected ? "bg-primary text-primary-foreground hover:bg-primary/80" : "hover:bg-muted")}
                              onClick={() => toggleItem(u.id, "times", t.id)}>
                              {t.nome}
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                    {/* Funções */}
                    {rolesList.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-muted-foreground w-16 shrink-0">Funções</span>
                        {rolesList.map(r => {
                          const selected = state.roles.includes(r.id);
                          return (
                            <Badge key={r.id} variant={selected ? "default" : "outline"}
                              className={cn("cursor-pointer text-[10px] px-1.5 py-0", selected ? "bg-primary text-primary-foreground hover:bg-primary/80" : "hover:bg-muted")}
                              onClick={() => toggleItem(u.id, "roles", r.id)}>
                              {r.nome}
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {!permsLoading && filteredUsuarios.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum usuário encontrado.</p>
          )}
        </div>

        {/* Footer */}
        <Separator />
        <div className="px-6 py-3 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={handleCancel} disabled={saving}>Cancelar</Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
