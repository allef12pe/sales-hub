import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type PermissionRpcRow = UserPermission;

export interface UserPermission {
  permissao: string;
  segmento_id: number | null;
  escopo: string;
  relacao_tipo: string;
  usuario_alvo_id: number | null;
  time_id: number | null;
  role_id: number | null;
}

export function usePermissoes() {
  const { user } = useAuth();
  const analyticsId = user?.analyticsId;

  const { data: permissions = [], isLoading } = useQuery({
    queryKey: ["user-permissions", analyticsId],
    queryFn: async () => {
      if (!analyticsId) return [];
      const { data, error } = await supabase.rpc("get_user_permissions", {
        p_usuario_id: analyticsId,
      } as never);
      if (error) {
        return [];
      }
      return (data ?? []) as PermissionRpcRow[];
    },
    enabled: !!analyticsId,
    staleTime: 5 * 60 * 1000,
  });

  // NOTE: Admin does NOT bypass granular permissions here.
  // Admins receive all granular permissions via `analytics.permissoes_padrao`
  // (role 3, escopo 'todos'). The frontend always respects the resolved set
  // returned by `get_user_permissions`.
  const hasPermission = (permissao: string, segmento_id?: number): boolean => {
    return permissions.some(
      (p: UserPermission) =>
        p.permissao === permissao &&
        (segmento_id === undefined || p.segmento_id === segmento_id || p.segmento_id === null)
    );
  };

  const isAdmin = user?.roles?.includes("ADMIN") ?? false;
  const isSupervisor = user?.roles?.includes("SUPERVISOR") ?? false;
  const isGerente = user?.roles?.includes("GERENTE") ?? false;
  const canAdminister = isAdmin || isSupervisor || isGerente;

  return {
    permissions,
    isLoading,
    hasPermission,
    isAdmin,
    canAdminister,
    canCreateVendas: hasPermission("venda.criar"),
    canEditVendas: hasPermission("venda.editar"),
    canDeleteVendas: hasPermission("venda.deletar"),
    canValidatePagamentos: hasPermission("pagamento.validar"),
    canDeletePagamentos: hasPermission("pagamento.deletar"),
    canViewLeads: hasPermission("lead.ver"),
    canCreateLeads: hasPermission("lead.criar"),
    canEditLeads: hasPermission("lead.editar"),
    canDeleteLeads: hasPermission("lead.deletar"),
    canViewMeetings: hasPermission("reuniao.ver"),
    canCreateMeetings: hasPermission("reuniao.marcar"),
    canCancelMeetings: hasPermission("reuniao.cancelar"),
    canConfirmMeetings: hasPermission("reuniao.confirmar"),
    canMarkNoShow: hasPermission("reuniao.noshow"),
    canViewAgenda: hasPermission("agenda.ver"),
    canEditMeetings: hasPermission("reuniao.editar"),
    canReceiveMeetings: hasPermission("reuniao.receber"),
    canViewDashboardMarketing: hasPermission("dashboard.marketing"),
    canViewDashboardAtendimento: hasPermission("dashboard.atendimento"),
    canViewDashboardLeads: hasPermission("dashboard.leads"),
    canViewDashboardIndividual: hasPermission("dashboard.individual"),
  };
}
