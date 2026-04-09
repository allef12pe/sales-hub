import { useState, useMemo, useEffect, useCallback } from "react";
import { Search, ArrowLeft, Minus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAllUsuarios, useTimes, useRoles, useSegmentos, useTimeMembros } from "@/hooks/useAdminData";
import { usePermissoesByType, PermissaoRecord } from "@/hooks/usePermissoesByType";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AcaoMassaModal, { PermTipo } from "./AcaoMassaModal";
import PermissaoCustomModal from "./PermissaoCustomModal";

interface Props {
  permissao: string;
  title: string;
  onBack: () => void;
}

interface UserPermState {
  enabled: boolean;
  tipo: PermTipo;
  segmentos: number[];
  times: number[];
  roles: number[];
  usuarios: number[];
  selectedTimeId?: number; // for padrao_time with multiple teams
}

const DEFAULT_STATE: UserPermState = { enabled: false, tipo: "proprio", segmentos: [], times: [], roles: [], usuarios: [] };

function inferTipo(p: { segmentos: number[]; times: number[]; roles: number[]; usuarios: number[]; escopo?: string }): PermTipo {
  const hasCustom = p.segmentos.length > 0 || p.times.length > 0 || p.roles.length > 0 || p.usuarios.length > 0;
  if (hasCustom) return "personalizado";
  return "proprio";
}

export default function PermissaoEditorView({ permissao, title, onBack }: Props) {
  const { data: usuarios = [] } = useAllUsuarios();
  const { data: timesList = [] } = useTimes();
  const { data: rolesList = [] } = useRoles();
  const { data: segmentos = [] } = useSegmentos();
  const { data: timeMembros = [] } = useTimeMembros();
  const { data: existingPerms = [], isLoading: permsLoading } = usePermissoesByType(permissao);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [filterTime, setFilterTime] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [userPerms, setUserPerms] = useState<Record<number, UserPermState>>({});
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [customModal, setCustomModal] = useState<{ userId: number } | null>(null);

  // Build user-to-teams map
  const userTeamsMap = useMemo(() => {
    const map: Record<number, number[]> = {};
    timeMembros.forEach(tm => {
      if (!map[tm.usuario_id]) map[tm.usuario_id] = [];
      map[tm.usuario_id].push(tm.time_id);
    });
    return map;
  }, [timeMembros]);

  // Hydrate
  useEffect(() => {
    if (permsLoading || hydrated) return;
    const state: Record<number, UserPermState> = {};
    existingPerms.forEach((p: PermissaoRecord) => {
      if (!state[p.usuario_id]) {
        state[p.usuario_id] = { enabled: true, tipo: "proprio", segmentos: [], times: [], roles: [], usuarios: [] };
      }
      if (p.escopo === "all") state[p.usuario_id].tipo = "todos";
      if (p.escopo === "role" && p.role_id) {
        // Check if it's their own role (padrao_funcao) vs personalizado
        const user = usuarios.find(u => u.id === p.usuario_id);
        if (user && p.role_id === user.role_id) {
          state[p.usuario_id].tipo = "padrao_funcao";
        } else {
          state[p.usuario_id].roles.push(p.role_id);
        }
      }
      if (p.escopo === "time" && p.time_id) {
        // Check if it's padrao_time (single time matching user's team)
        const userTeams = userTeamsMap[p.usuario_id] ?? [];
        if (userTeams.includes(p.time_id) && !state[p.usuario_id].times.length) {
          state[p.usuario_id].tipo = "padrao_time";
          state[p.usuario_id].selectedTimeId = p.time_id;
        } else {
          state[p.usuario_id].times.push(p.time_id);
        }
      }
      if (p.segmento_id) state[p.usuario_id].segmentos.push(p.segmento_id);
    });
    // Infer tipo for those not yet set
    Object.entries(state).forEach(([, s]) => {
      if (s.tipo !== "todos" && s.tipo !== "padrao_funcao" && s.tipo !== "padrao_time") {
        s.tipo = inferTipo(s);
      }
    });
    setUserPerms(state);
    setHydrated(true);
  }, [permsLoading, existingPerms, hydrated, usuarios, userTeamsMap]);

  const activeUsuarios = useMemo(() => usuarios.filter(u => u.ativo), [usuarios]);

  const filteredUsuarios = useMemo(() => {
    let list = activeUsuarios;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(u => u.nome.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }
    if (filterRole !== "all") list = list.filter(u => u.role_id === Number(filterRole));
    if (filterTime !== "all") {
      const timeId = Number(filterTime);
      const usersInTime = new Set(timeMembros.filter(tm => tm.time_id === timeId).map(tm => tm.usuario_id));
      list = list.filter(u => usersInTime.has(u.id));
    }
    return list;
  }, [activeUsuarios, search, filterRole, filterTime, timeMembros]);

  const getState = useCallback((id: number): UserPermState => userPerms[id] ?? DEFAULT_STATE, [userPerms]);

  const updateUser = (id: number, patch: Partial<UserPermState>) => {
    setUserPerms(prev => ({ ...prev, [id]: { ...getState(id), ...patch } }));
  };

  // Selection
  const allFilteredSelected = filteredUsuarios.length > 0 && filteredUsuarios.every(u => selectedIds.has(u.id));
  const someFilteredSelected = filteredUsuarios.some(u => selectedIds.has(u.id));

  const toggleSelectAll = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredUsuarios.forEach(u => next.delete(u.id));
      } else {
        filteredUsuarios.forEach(u => next.add(u.id));
      }
      return next;
    });
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // Permission tipo change
  const handleTipoChange = (userId: number, tipo: PermTipo) => {
    if (tipo === "personalizado") {
      setCustomModal({ userId });
      return;
    }
    if (tipo === "padrao_time") {
      const userTeams = userTeamsMap[userId] ?? [];
      if (userTeams.length === 0) {
        // Fallback to padrao_funcao
        toast.info("Usuário não pertence a nenhum time. Aplicando padrão da função.");
        updateUser(userId, { enabled: true, tipo: "padrao_funcao", segmentos: [], times: [], roles: [], usuarios: [] });
        return;
      }
      updateUser(userId, { enabled: true, tipo, segmentos: [], times: [], roles: [], usuarios: [], selectedTimeId: userTeams[0] });
      return;
    }
    updateUser(userId, { enabled: true, tipo, segmentos: [], times: [], roles: [], usuarios: [] });
  };

  // Bulk apply
  const handleBulkApply = (enabled: boolean, tipo: PermTipo) => {
    if (tipo === "personalizado") {
      toast.info("Para permissões personalizadas em massa, edite individualmente.");
      return;
    }
    setUserPerms(prev => {
      const next = { ...prev };
      selectedIds.forEach(id => {
        if (tipo === "padrao_time") {
          const userTeams = userTeamsMap[id] ?? [];
          if (userTeams.length === 0) {
            // fallback to padrao_funcao
            next[id] = { ...(next[id] ?? DEFAULT_STATE), enabled, tipo: "padrao_funcao", segmentos: [], times: [], roles: [], usuarios: [] };
          } else {
            next[id] = { ...(next[id] ?? DEFAULT_STATE), enabled, tipo, segmentos: [], times: [], roles: [], usuarios: [], selectedTimeId: userTeams[0] };
          }
        } else {
          next[id] = { ...(next[id] ?? DEFAULT_STATE), enabled, tipo, segmentos: [], times: [], roles: [], usuarios: [] };
        }
      });
      return next;
    });
    setSelectedIds(new Set());
  };

  // Custom modal confirm
  const handleCustomConfirm = (data: { roles: number[]; times: number[]; segmentos: number[]; usuarios: number[] }) => {
    if (!customModal) return;
    updateUser(customModal.userId, { enabled: true, tipo: "personalizado", ...data });
    setCustomModal(null);
  };

  // Save
  const handleSave = async () => {
    setSaving(true);
    try {
      const existingByUser: Record<number, PermissaoRecord[]> = {};
      existingPerms.forEach((p: PermissaoRecord) => {
        if (!existingByUser[p.usuario_id]) existingByUser[p.usuario_id] = [];
        existingByUser[p.usuario_id].push(p);
      });

      const toDelete: number[] = [];
      const toInsert: Array<{ usuario_id: number; escopo: string; segmento_id?: number; time_id?: number; role_id?: number }> = [];

      const allUserIds = new Set([...Object.keys(userPerms).map(Number), ...Object.keys(existingByUser).map(Number)]);

      for (const userId of allUserIds) {
        const state = getState(userId);
        const existing = existingByUser[userId] ?? [];
        const user = activeUsuarios.find(u => u.id === userId);

        if (!state.enabled) {
          existing.forEach(p => toDelete.push(p.id));
          continue;
        }

        const desired: Array<{ segmento_id?: number; time_id?: number; role_id?: number; escopo: string }> = [];
        switch (state.tipo) {
          case "proprio": desired.push({ escopo: "proprio" }); break;
          case "todos": desired.push({ escopo: "all" }); break;
          case "padrao_funcao": desired.push({ role_id: user?.role_id ?? undefined, escopo: "role" }); break;
          case "padrao_time": {
            const timeId = state.selectedTimeId ?? (userTeamsMap[userId]?.[0]);
            if (timeId) {
              desired.push({ time_id: timeId, escopo: "time" });
            } else {
              // fallback
              desired.push({ role_id: user?.role_id ?? undefined, escopo: "role" });
            }
            break;
          }
          case "personalizado":
            state.segmentos.forEach(id => desired.push({ segmento_id: id, escopo: "segmento" }));
            state.times.forEach(id => desired.push({ time_id: id, escopo: "time" }));
            state.roles.forEach(id => desired.push({ role_id: id, escopo: "role" }));
            if (desired.length === 0) desired.push({ escopo: "proprio" });
            break;
        }

        existing.forEach(p => {
          const match = desired.find(d =>
            (d.segmento_id ?? null) === (p.segmento_id ?? null) &&
            (d.time_id ?? null) === (p.time_id ?? null) &&
            (d.role_id ?? null) === (p.role_id ?? null) &&
            d.escopo === p.escopo
          );
          if (!match) toDelete.push(p.id);
        });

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

      for (const id of toDelete) {
        await supabase.rpc("delete_usuario_permissao", { p_id: id } as any);
      }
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
      onBack();
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Erro ao salvar permissões.");
    } finally {
      setSaving(false);
    }
  };

  const activeSegmentos = segmentos.filter(s => s.ativo);
  const customState = customModal ? getState(customModal.userId) : null;

  return (
    <div className="flex flex-col h-full">
      {/* Fixed header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border pb-3 space-y-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-sm font-semibold truncate flex-1">{title}</h2>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            disabled={selectedIds.size === 0}
            onClick={() => setBulkOpen(true)}
          >
            Ação em massa {selectedIds.size > 0 && `(${selectedIds.size})`}
          </Button>
          <Button variant="ghost" size="sm" onClick={onBack} disabled={saving}>Cancelar</Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>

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
      </div>

      {/* Table header */}
      <div className="sticky top-[104px] z-[9] bg-background border-b border-border">
        <div className="grid grid-cols-[40px_40px_1fr_220px] items-center gap-2 px-2 py-2 text-xs font-medium text-muted-foreground">
          <div className="flex items-center justify-center">
            {someFilteredSelected && !allFilteredSelected ? (
              <button onClick={toggleSelectAll} className="h-4 w-4 rounded-sm border border-primary bg-primary flex items-center justify-center">
                <Minus className="h-3 w-3 text-primary-foreground" />
              </button>
            ) : (
              <Checkbox checked={allFilteredSelected} onCheckedChange={toggleSelectAll} />
            )}
          </div>
          <div />
          <div>Usuários</div>
          <div>Permissão</div>
        </div>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto">
        {permsLoading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
        ) : filteredUsuarios.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Nenhum usuário encontrado.</p>
        ) : filteredUsuarios.map(u => {
          const state = getState(u.id);
          const userTeams = userTeamsMap[u.id] ?? [];
          const hasTeams = userTeams.length > 0;
          return (
            <div key={u.id} className="grid grid-cols-[40px_40px_1fr_220px] items-center gap-2 px-2 py-2.5 border-b border-border/50 hover:bg-muted/30">
              <div className="flex items-center justify-center">
                <Checkbox checked={selectedIds.has(u.id)} onCheckedChange={() => toggleSelect(u.id)} />
              </div>
              <div className="flex items-center justify-center">
                <Switch checked={state.enabled} onCheckedChange={v => updateUser(u.id, { enabled: v })} className="scale-90" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{u.nome}</p>
                <p className="text-xs text-muted-foreground truncate">{u.role_nome}</p>
              </div>
              <div className="flex items-center gap-1">
                {state.enabled ? (
                  <>
                    <Select value={state.tipo} onValueChange={v => handleTipoChange(u.id, v as PermTipo)}>
                      <SelectTrigger className="h-8 text-xs flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="proprio">Próprio</SelectItem>
                        <SelectItem value="padrao_funcao">Padrão da função</SelectItem>
                        <SelectItem value="padrao_time" disabled={!hasTeams}>
                          Padrão do time{!hasTeams ? " (sem time)" : ""}
                        </SelectItem>
                        <SelectItem value="todos">Todos</SelectItem>
                        <SelectItem value="personalizado">Personalizado</SelectItem>
                      </SelectContent>
                    </Select>
                    {state.tipo === "personalizado" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => setCustomModal({ userId: u.id })}
                        title="Editar permissão personalizada"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {state.tipo === "padrao_time" && userTeams.length > 1 && (
                      <Select
                        value={String(state.selectedTimeId ?? userTeams[0])}
                        onValueChange={v => updateUser(u.id, { selectedTimeId: Number(v) })}
                      >
                        <SelectTrigger className="h-8 text-xs w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {userTeams.map(tid => {
                            const t = timesList.find(t => t.id === tid);
                            return <SelectItem key={tid} value={String(tid)}>{t?.nome ?? `Time ${tid}`}</SelectItem>;
                          })}
                        </SelectContent>
                      </Select>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bulk action modal */}
      <AcaoMassaModal
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        count={selectedIds.size}
        onApply={handleBulkApply}
      />

      {/* Custom permission modal */}
      {customModal && (
        <PermissaoCustomModal
          open={!!customModal}
          onOpenChange={open => { if (!open) setCustomModal(null); }}
          roles={rolesList}
          times={timesList}
          segmentos={activeSegmentos}
          usuarios={activeUsuarios.map(u => ({ id: u.id, nome: u.nome }))}
          initialRoles={customState?.roles ?? []}
          initialTimes={customState?.times ?? []}
          initialSegmentos={customState?.segmentos ?? []}
          initialUsuarios={customState?.usuarios ?? []}
          onConfirm={handleCustomConfirm}
        />
      )}
    </div>
  );
}
