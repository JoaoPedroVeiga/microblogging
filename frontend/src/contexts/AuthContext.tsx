"use client";

import { createContext, useContext, useState, useEffect } from "react";
import api from "@/lib/api";
import type { User } from "@/types/user";
import { getToken, setToken, setUser, logoutStorage } from "@/lib/auth";

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = getToken();
      if (token) {
        const response = await api.get<User>("/auth/profile");
        setUserState(response.data);
        setUser(response.data);
      }
    } catch {
      logoutStorage();
      setUserState(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await api.post<{ access_token: string; user: User }>(
      "/auth/login",
      { email, password }
    );
    const { access_token, user: userData } = response.data;
    setToken(access_token);
    setUser(userData);
    setUserState(userData);
  };

  const register = async (data: RegisterData) => {
    const response = await api.post<{ access_token: string; user: User }>(
      "/auth/register",
      data
    );
    const { access_token, user: userData } = response.data;
    setToken(access_token);
    setUser(userData);
    setUserState(userData);
  };

  const logout = () => {
    logoutStorage();
    setUserState(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
