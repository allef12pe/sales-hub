import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAllUsuarios, useTimes, useRoles, useSegmentos } from "@/hooks/useAdminData";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  permissao: string;
  title: string;
}

interface UserPermState {
  enabled: boolean;
  segmentos: number[];
}

export default function PermissaoEditorModal({ open, onOpenChange, permissao, title }: Props) {
  const { data: usuarios = [] } = useAllUsuarios();
  const { data: times = [] } = useTimes();
  const { data: roles = [] } = useRoles();
  const { data: segmentos = [] } = useSegmentos();

  const [search, setSearch] = useState("");
  const [filterTime, setFilterTime] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all");

  // Track per-user permission state
  const [userPerms, setUserPerms] = useState<Record<number, UserPermState>>({});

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

    // Time filtering would need time_membros data - for now we show all
    return list;
  }, [activeUsuarios, search, filterRole]);

  const getPermState = (userId: number): UserPermState => {
    return userPerms[userId] ?? { enabled: false, segmentos: [] };
  };

  const toggleUser = (userId: number) => {
    setUserPerms(prev => ({
      ...prev,
      [userId]: {
        ...getPermState(userId),
        enabled: !getPermState(userId).enabled,
      },
    }));
  };

  const toggleSegmento = (userId: number, segmentoId: number) => {
    const current = getPermState(userId);
    const segs = current.segmentos.includes(segmentoId)
      ? current.segmentos.filter(s => s !== segmentoId)
      : [...current.segmentos, segmentoId];
    setUserPerms(prev => ({
      ...prev,
      [userId]: { ...current, segmentos: segs },
    }));
  };

  const toggleAllFiltered = (enable: boolean) => {
    setUserPerms(prev => {
      const next = { ...prev };
      filteredUsuarios.forEach(u => {
        next[u.id] = { ...(next[u.id] ?? { enabled: false, segmentos: [] }), enabled: enable };
      });
      return next;
    });
  };

  const allFilteredEnabled = filteredUsuarios.length > 0 && filteredUsuarios.every(u => getPermState(u.id).enabled);

  const handleSave = () => {
    // TODO: call upsert_usuario_permissao for each changed user
    console.log("Saving permissions for", permissao, userPerms);
    onOpenChange(false);
  };

  const handleCancel = () => {
    setUserPerms({});
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-3">
          <DialogTitle className="text-base">{title}</DialogTitle>
          <p className="text-xs text-muted-foreground">Permissão: {permissao}</p>
        </DialogHeader>

        {/* Filters Bar */}
        <div className="px-6 pb-3 space-y-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar usuário..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue placeholder="Função" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas funções</SelectItem>
                {roles.map(r => (
                  <SelectItem key={r.id} value={String(r.id)}>{r.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterTime} onValueChange={setFilterTime}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue placeholder="Time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos times</SelectItem>
                {times.map(t => (
                  <SelectItem key={t.id} value={String(t.id)}>{t.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{filteredUsuarios.length} usuário(s)</p>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7"
              onClick={() => toggleAllFiltered(!allFilteredEnabled)}
            >
              {allFilteredEnabled ? "Desativar todos" : "Ativar todos"}
            </Button>
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-1">
          {filteredUsuarios.map(u => {
            const state = getPermState(u.id);
            return (
              <div key={u.id} className="flex items-center gap-3 py-2.5 border-b border-border/50 last:border-0">
                <Switch
                  checked={state.enabled}
                  onCheckedChange={() => toggleUser(u.id)}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{u.nome}</p>
                  <p className="text-xs text-muted-foreground truncate">{u.role_nome}</p>
                </div>
                {/* Segment multi-select as badges */}
                <div className="flex items-center gap-1 flex-wrap justify-end max-w-[200px]">
                  {segmentos.filter(s => s.ativo).map(seg => {
                    const selected = state.segmentos.includes(seg.id);
                    return (
                      <Badge
                        key={seg.id}
                        variant={selected ? "default" : "outline"}
                        className={cn(
                          "cursor-pointer text-[10px] px-1.5 py-0",
                          selected
                            ? "bg-primary text-primary-foreground hover:bg-primary/80"
                            : "hover:bg-muted"
                        )}
                        onClick={() => toggleSegmento(u.id, seg.id)}
                      >
                        {seg.nome}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {filteredUsuarios.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum usuário encontrado.</p>
          )}
        </div>

        {/* Footer */}
        <Separator />
        <div className="px-6 py-3 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={handleCancel}>Cancelar</Button>
          <Button size="sm" onClick={handleSave}>Salvar alterações</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
