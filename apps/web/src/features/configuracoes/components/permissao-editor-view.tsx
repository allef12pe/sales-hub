"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { Search, Minus, Pencil } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useAdminUsuarios, useAdminTimes, useAdminFuncoes } from "@/features/configuracoes";
import {
  usePermissoesByTipo,
  useBatchPermissoes,
  useSegmentos,
} from "../hooks/use-permissoes";
import type { PermissaoRecord } from "@sales-hub/contracts";

// ── Types ─────────────────────────────────────────────────────────────────────

type PermTipo = "proprio" | "padrao_funcao" | "padrao_time" | "todos" | "personalizado";

interface UserPermState {
  enabled: boolean;
  tipo: PermTipo;
  segmentos: string[];
  times: string[];
  roles: string[];
  selectedTimeId?: string;
}

const DEFAULT_STATE: UserPermState = {
  enabled: false,
  tipo: "proprio",
  segmentos: [],
  times: [],
  roles: [],
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  permissao: string;
  title: string;
  onBack: () => void;
}

// ── Componente ────────────────────────────────────────────────────────────────

export function PermissaoEditorView({ permissao, title, onBack }: Props) {
  const { data: usuariosData } = useAdminUsuarios();
  const { data: timesData } = useAdminTimes();
  const { data: funcoesData } = useAdminFuncoes();
  const { data: segmentosData } = useSegmentos();
  const { data: existingPermsData, isLoading: permsLoading } = usePermissoesByTipo(permissao);
  const { mutateAsync: batchSave } = useBatchPermissoes();

  const usuarios = usuariosData?.data ?? [];
  const timesList = timesData?.data ?? [];
  const rolesList = funcoesData?.data ?? [];
  const segmentos = segmentosData?.data ?? [];
  const existingPerms: PermissaoRecord[] = existingPermsData?.data ?? [];

  const [search, setSearch] = useState("");
  const [filterTime, setFilterTime] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [userPerms, setUserPerms] = useState<Record<string, UserPermState>>({});
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkTipo, setBulkTipo] = useState<PermTipo>("proprio");
  const [bulkEnabled, setBulkEnabled] = useState(true);

  // Build user-to-teams map from TimeMembro
  const userTeamsMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    timesList.forEach((t) => {
      t.membros?.forEach((m: { id: string }) => {
        if (!map[m.id]) map[m.id] = [];
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- garantido pelo if acima
        map[m.id]!.push(t.id);
      });
    });
    return map;
  }, [timesList]);

  // Hydrate state from existing permissions
  useEffect(() => {
    if (permsLoading || hydrated) return;
    const state: Record<string, UserPermState> = {};
    existingPerms.forEach((p) => {
      if (!state[p.usuarioId]) {
        state[p.usuarioId] = { enabled: true, tipo: "proprio", segmentos: [], times: [], roles: [] };
      }
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- garantido pelo if acima
      const s = state[p.usuarioId]!;
      if (p.escopo === "all") {
        s.tipo = "todos";
      } else if (p.escopo === "role" && p.roleId) {
        const user = usuarios.find((u) => u.id === p.usuarioId);
        if (user && p.roleId === (user as { id: string; roleId?: string }).roleId) {
          s.tipo = "padrao_funcao";
        } else {
          s.roles.push(p.roleId);
        }
      } else if (p.escopo === "time" && p.timeId) {
        const userTeams = userTeamsMap[p.usuarioId] ?? [];
        if (userTeams.includes(p.timeId) && !s.times.length) {
          s.tipo = "padrao_time";
          s.selectedTimeId = p.timeId;
        } else {
          s.times.push(p.timeId);
        }
      } else if (p.segmentoId) {
        s.segmentos.push(p.segmentoId);
      }
    });
    setUserPerms(state);
    setHydrated(true);
  }, [permsLoading, existingPerms, hydrated, usuarios, userTeamsMap]);

  const activeUsuarios = useMemo(
    () => usuarios.filter((u) => (u as { ativo?: boolean }).ativo !== false),
    [usuarios],
  );

  const filteredUsuarios = useMemo(() => {
    let list = activeUsuarios;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (u) =>
          (u.nome ?? "").toLowerCase().includes(q) ||
          (u.email ?? "").toLowerCase().includes(q),
      );
    }
    if (filterRole !== "all") {
      list = list.filter(
        (u) => (u as { id: string; roleNome?: string; roleId?: string }).roleNome === filterRole,
      );
    }
    if (filterTime !== "all") {
      const usersInTime = new Set(
        timesList
          .find((t) => t.id === filterTime)
          ?.membros?.map((m: { id: string }) => m.id) ?? [],
      );
      list = list.filter((u) => usersInTime.has(u.id));
    }
    return list;
  }, [activeUsuarios, search, filterRole, filterTime, timesList]);

  const getState = useCallback(
    (id: string): UserPermState => userPerms[id] ?? DEFAULT_STATE,
    [userPerms],
  );

  const updateUser = (id: string, patch: Partial<UserPermState>) => {
    setUserPerms((prev) => ({ ...prev, [id]: { ...getState(id), ...patch } }));
  };

  // Selection
  const allSelected =
    filteredUsuarios.length > 0 &&
    filteredUsuarios.every((u) => selectedIds.has(u.id));
  const someSelected = filteredUsuarios.some((u) => selectedIds.has(u.id));

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        filteredUsuarios.forEach((u) => next.delete(u.id));
      } else {
        filteredUsuarios.forEach((u) => next.add(u.id));
      }
      return next;
    });
  };

  // Bulk apply
  const handleBulkApply = () => {
    setUserPerms((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id) => {
        if (bulkTipo === "padrao_time") {
          const userTeams = userTeamsMap[id] ?? [];
          next[id] = {
            ...(next[id] ?? DEFAULT_STATE),
            enabled: bulkEnabled,
            tipo: userTeams.length > 0 ? "padrao_time" : "padrao_funcao",
            segmentos: [],
            times: [],
            roles: [],
            selectedTimeId: userTeams[0],
          };
        } else {
          next[id] = {
            ...(next[id] ?? DEFAULT_STATE),
            enabled: bulkEnabled,
            tipo: bulkTipo,
            segmentos: [],
            times: [],
            roles: [],
          };
        }
      });
      return next;
    });
    setSelectedIds(new Set());
  };

  // Save
  const handleSave = async () => {
    setSaving(true);
    try {
      const existingByUser: Record<string, PermissaoRecord[]> = {};
      existingPerms.forEach((p) => {
        if (!existingByUser[p.usuarioId]) existingByUser[p.usuarioId] = [];
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- garantido pelo if acima
        existingByUser[p.usuarioId]!.push(p);
      });

      const deleteIds: string[] = [];
      const upsert: Array<{
        usuarioId: string;
        escopo: string;
        relacaoTipo: string;
        timeId?: string | null;
        roleId?: string | null;
        segmentoId?: string | null;
      }> = [];

      const allUserIds = new Set([
        ...Object.keys(userPerms),
        ...Object.keys(existingByUser),
      ]);

      for (const userId of allUserIds) {
        const state = getState(userId);
        const existing = existingByUser[userId] ?? [];
        const user = activeUsuarios.find((u) => u.id === userId);

        if (!state.enabled) {
          existing.forEach((p) => deleteIds.push(p.id));
          continue;
        }

        const desired: Array<{
          escopo: string;
          relacaoTipo: string;
          timeId?: string | null;
          roleId?: string | null;
          segmentoId?: string | null;
        }> = [];

        switch (state.tipo) {
          case "proprio":
            desired.push({ escopo: "proprio", relacaoTipo: "none" });
            break;
          case "todos":
            desired.push({ escopo: "all", relacaoTipo: "none" });
            break;
          case "padrao_funcao":
            desired.push({
              escopo: "role",
              relacaoTipo: "none",
              roleId: (user as { id: string; roleId?: string })?.roleId ?? null,
            });
            break;
          case "padrao_time": {
            const timeId = state.selectedTimeId ?? (userTeamsMap[userId]?.[0]);
            if (timeId) {
              desired.push({ escopo: "time", relacaoTipo: "none", timeId });
            } else {
              desired.push({ escopo: "proprio", relacaoTipo: "none" });
            }
            break;
          }
          case "personalizado":
            state.segmentos.forEach((id) =>
              desired.push({ escopo: "segmento", relacaoTipo: "none", segmentoId: id }),
            );
            state.times.forEach((id) =>
              desired.push({ escopo: "time", relacaoTipo: "none", timeId: id }),
            );
            state.roles.forEach((id) =>
              desired.push({ escopo: "role", relacaoTipo: "none", roleId: id }),
            );
            if (desired.length === 0)
              desired.push({ escopo: "proprio", relacaoTipo: "none" });
            break;
        }

        // What's already there and not desired → delete
        existing.forEach((p) => {
          const match = desired.find(
            (d) =>
              (d.segmentoId ?? null) === (p.segmentoId ?? null) &&
              (d.timeId ?? null) === (p.timeId ?? null) &&
              (d.roleId ?? null) === (p.roleId ?? null) &&
              d.escopo === p.escopo,
          );
          if (!match) deleteIds.push(p.id);
        });

        // What's desired but not already there → insert
        desired.forEach((d) => {
          const match = existing.find(
            (p) =>
              (d.segmentoId ?? null) === (p.segmentoId ?? null) &&
              (d.timeId ?? null) === (p.timeId ?? null) &&
              (d.roleId ?? null) === (p.roleId ?? null) &&
              d.escopo === p.escopo,
          );
          if (!match) {
            upsert.push({ usuarioId: userId, ...d, relacaoTipo: d.relacaoTipo ?? "none" });
          }
        });
      }

      await batchSave({ permissao, upsert, deleteIds });
      onBack();
    } catch (err) {
      console.error("Erro ao salvar permissões:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="shrink-0 border-b border-border pb-3 mb-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">
              Permissões / <span className="font-medium text-foreground">{title}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onBack} disabled={saving}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : "Salvar alterações"}
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar usuário..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Select value={filterRole} onValueChange={setFilterRole}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue placeholder="Função" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas funções</SelectItem>
              {rolesList.map((r) => (
                <SelectItem key={r.id} value={r.nome}>
                  {r.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterTime} onValueChange={setFilterTime}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue placeholder="Time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos times</SelectItem>
              {timesList.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Bulk action bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 bg-muted/40 rounded-md px-3 py-2">
            <span className="text-xs text-muted-foreground">
              {selectedIds.size} selecionado(s):
            </span>
            <Select value={bulkTipo} onValueChange={(v) => setBulkTipo(v as PermTipo)}>
              <SelectTrigger className="h-8 w-44 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="proprio">Próprio</SelectItem>
                <SelectItem value="padrao_funcao">Padrão da função</SelectItem>
                <SelectItem value="padrao_time">Padrão do time</SelectItem>
                <SelectItem value="todos">Todos</SelectItem>
              </SelectContent>
            </Select>
            <Switch
              checked={bulkEnabled}
              onCheckedChange={setBulkEnabled}
              className="scale-90"
            />
            <span className="text-xs text-muted-foreground">
              {bulkEnabled ? "Habilitado" : "Desabilitado"}
            </span>
            <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={handleBulkApply}>
              Aplicar
            </Button>
          </div>
        )}
      </div>

      {/* Table header */}
      <div className="shrink-0 border-b border-border">
        <div className="grid grid-cols-[40px_40px_1fr_220px] items-center gap-2 px-2 py-2 text-xs font-medium text-muted-foreground">
          <div className="flex items-center justify-center">
            {someSelected && !allSelected ? (
              <button
                onClick={toggleSelectAll}
                className="h-4 w-4 rounded-sm border border-primary bg-primary flex items-center justify-center"
              >
                <Minus className="h-3 w-3 text-primary-foreground" />
              </button>
            ) : (
              <Checkbox
                checked={allSelected}
                onCheckedChange={toggleSelectAll}
              />
            )}
          </div>
          <div />
          <div>Usuários</div>
          <div>Permissão</div>
        </div>
      </div>

      {/* Scrollable user list */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {permsLoading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
        ) : filteredUsuarios.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum usuário encontrado.
          </p>
        ) : (
          filteredUsuarios.map((u) => {
            const state = getState(u.id);
            const userTeams = userTeamsMap[u.id] ?? [];
            const hasTeams = userTeams.length > 0;

            return (
              <div
                key={u.id}
                className="grid grid-cols-[40px_40px_1fr_220px] items-center gap-2 px-2 py-2.5 border-b border-border/50 hover:bg-muted/30"
              >
                <div className="flex items-center justify-center">
                  <Checkbox
                    checked={selectedIds.has(u.id)}
                    onCheckedChange={() => {
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        next.has(u.id) ? next.delete(u.id) : next.add(u.id);
                        return next;
                      });
                    }}
                  />
                </div>
                <div className="flex items-center justify-center">
                  <Switch
                    checked={state.enabled}
                    onCheckedChange={(v) => updateUser(u.id, { enabled: v })}
                    className="scale-90"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{u.nome}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {(u as { roleNome?: string }).roleNome ?? "—"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {state.enabled ? (
                    <>
                      <Select
                        value={state.tipo}
                        onValueChange={(v) => updateUser(u.id, { tipo: v as PermTipo })}
                      >
                        <SelectTrigger className="h-8 text-xs flex-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="proprio">Próprio</SelectItem>
                          <SelectItem value="padrao_funcao">Padrão da função</SelectItem>
                          <SelectItem
                            value="padrao_time"
                            disabled={!hasTeams}
                          >
                            Padrão do time{!hasTeams ? " (sem time)" : ""}
                          </SelectItem>
                          <SelectItem value="todos">Todos</SelectItem>
                        </SelectContent>
                      </Select>
                      {state.tipo === "padrao_time" && userTeams.length > 1 && (
                        <Select
                          value={state.selectedTimeId ?? userTeams[0]}
                          onValueChange={(v) => updateUser(u.id, { selectedTimeId: v })}
                        >
                          <SelectTrigger className="h-8 text-xs w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {userTeams.map((tid) => {
                              const t = timesList.find((t) => t.id === tid);
                              return (
                                <SelectItem key={tid} value={tid}>
                                  {t?.nome ?? `Time ${tid}`}
                                </SelectItem>
                              );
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
          })
        )}
      </div>

      {/* Segmentos list (informativo) */}
      {segmentos.length > 0 && (
        <div className="shrink-0 border-t border-border pt-2 mt-2">
          <p className="text-xs text-muted-foreground px-2">
            {segmentos.length} segmentos disponíveis para permissão personalizada
          </p>
        </div>
      )}
    </div>
  );
}
