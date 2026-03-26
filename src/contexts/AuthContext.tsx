import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface User {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

interface MockUser extends User {
  password: string;
}

const MOCK_USERS: MockUser[] = [
  { id: "1", name: "Ana SDR", email: "sdr@email.com", password: "123", roles: ["SDR"] },
  { id: "2", name: "Bruno Closer", email: "closer@email.com", password: "123", roles: ["CLOSER"] },
  { id: "3", name: "Carla Social", email: "social.seller@email.com", password: "123", roles: ["SOCIAL_SELLER"] },
  { id: "4", name: "Diego Líder SDR", email: "sdr.lider@email.com", password: "123", roles: ["SDR_LEADER"] },
  { id: "5", name: "Elena Líder Closer", email: "closer.lider@email.com", password: "123", roles: ["CLOSER_LEADER"] },
  { id: "6", name: "Felipe Growth", email: "growth@email.com", password: "123", roles: ["GROWTH_LEADER"] },
  { id: "7", name: "Gabriel Admin", email: "admin@email.com", password: "123", roles: ["ADMIN"] },
];

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  login: () => false,
  logout: () => {},
});

const STORAGE_KEY = "sales_hub_user";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback((email: string, password: string): boolean => {
    const found = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!found) return false;
    const { password: _, ...safeUser } = found;
    setUser(safeUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    return true;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
