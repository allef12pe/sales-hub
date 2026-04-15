import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export interface User {
  id: string;
  name: string;
  email: string;
  roles: string[];
  photoUrl?: string;
  analyticsId?: number;
  nutshellId?: number;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  loading: true,
  loginWithGoogle: async () => {},
  logout: async () => {},
});

async function linkAndBuildUser(supabaseUser: SupabaseUser): Promise<User> {
  const meta = supabaseUser.user_metadata;
  const { data, error } = await supabase.rpc("link_auth_user", {
    p_auth_id: supabaseUser.id,
    p_email: supabaseUser.email ?? "",
    p_nome: meta?.full_name ?? meta?.name ?? supabaseUser.email ?? "",
    p_photo: meta?.avatar_url ?? meta?.picture ?? "",
  } as any);

  if (error) {
    console.error("link_auth_user error:", error);
    // Fallback user from auth metadata
    return {
      id: supabaseUser.id,
      name: meta?.full_name ?? meta?.name ?? supabaseUser.email ?? "",
      email: supabaseUser.email ?? "",
      roles: [],
    };
  }

  const row = (data as any[])?.[0];
  if (!row) {
    return {
      id: supabaseUser.id,
      name: meta?.full_name ?? supabaseUser.email ?? "",
      email: supabaseUser.email ?? "",
      roles: [],
    };
  }

  return {
    id: supabaseUser.id,
    name: row.nome ?? "",
    email: row.email ?? "",
    roles: row.funcao ? [row.funcao.toUpperCase()] : [],
    photoUrl: row.photo_url ?? undefined,
    analyticsId: row.id ? Number(row.id) : undefined,
    nutshellId: row.nutshell_id ? Number(row.nutshell_id) : undefined,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          // Use setTimeout to avoid Supabase deadlock on token refresh
          setTimeout(async () => {
            const appUser = await linkAndBuildUser(session.user);
            setUser(appUser);
            setLoading(false);
          }, 0);
        } else {
          setUser(null);
          setLoading(false);
        }
      }
    );

    // THEN check existing session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const appUser = await linkAndBuildUser(session.user);
        setUser(appUser);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const redirectTo = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const isEmbedded = window.self !== window.top;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: isEmbedded,
      },
    });

    if (error) {
      console.error("google_oauth_error:", error);
      throw error;
    }

    if (isEmbedded && data?.url) {
      try {
        window.top?.location.assign(data.url);
      } catch {
        window.open(data.url, "_blank", "noopener,noreferrer");
      }
    }
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, loading, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
