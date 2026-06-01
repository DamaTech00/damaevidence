"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearTokens, setTokens, type User } from "@/lib/api";
import { DEMO_USER } from "@/lib/mock";

/** Demo mode: skip auth entirely and use a seeded user. */
const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (access: string, refresh: string) => Promise<void>;
  logout: () => void;
  devLogin: (email: string, name: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(DEMO ? DEMO_USER : null);
  const [loading, setLoading] = useState(!DEMO);

  const login = useCallback(async (access: string, refresh: string) => {
    setTokens(access, refresh);
    // Store refresh in sessionStorage (tab-scoped, safer than localStorage)
    sessionStorage.setItem("dama_refresh", refresh);
    const me = await api.auth.me();
    setUser(me);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    sessionStorage.removeItem("dama_refresh");
    setUser(null);
  }, []);

  const devLogin = useCallback(async (email: string, name: string) => {
    const tokens = await api.auth.devLogin(email, name);
    await login(tokens.access_token, tokens.refresh_token);
  }, [login]);

  // On mount: try to restore session from sessionStorage refresh token
  useEffect(() => {
    if (DEMO) return; // demo mode: already "logged in"
    const stored = sessionStorage.getItem("dama_refresh");
    if (!stored) { setLoading(false); return; }

    api.auth.refresh(stored)
      .then(async (tokens) => {
        setTokens(tokens.access_token, tokens.refresh_token);
        sessionStorage.setItem("dama_refresh", tokens.refresh_token);
        const me = await api.auth.me();
        setUser(me);
      })
      .catch(() => {
        sessionStorage.removeItem("dama_refresh");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, devLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
