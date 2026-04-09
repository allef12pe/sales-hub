import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Segmento {
  id: number;
  nome: string;
  descricao: string | null;
  entidade_tipo: string;
  ativo: boolean;
}

export interface Time {
  id: number;
  nome: string;
  nutshell_id: number | null;
}

export interface Role {
  id: number;
  nome: string;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  foto_url: string;
  role_id: number | null;
  role_nome: string;
  ativo: boolean;
}

export function useSegmentos() {
  return useQuery({
    queryKey: ["segmentos"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_segmentos_list" as any);
      if (error) throw error;
      return (data as unknown as Segmento[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useTimes() {
  return useQuery({
    queryKey: ["times"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_times_list" as any);
      if (error) throw error;
      return (data as unknown as Time[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useRoles() {
  return useQuery({
    queryKey: ["roles-list"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_roles_list" as any);
      if (error) throw error;
      return (data as unknown as Role[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export interface TimeMembro {
  usuario_id: number;
  time_id: number;
}

export function useTimeMembros() {
  return useQuery({
    queryKey: ["time-membros"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_time_membros" as any);
      if (error) throw error;
      return (data as unknown as TimeMembro[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useAllUsuarios() {
  return useQuery({
    queryKey: ["all-usuarios"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_all_usuarios" as any);
      if (error) throw error;
      return (data as unknown as Usuario[]) ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
