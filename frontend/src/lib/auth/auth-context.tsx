"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Account, Role, User } from "@/domains/identity/entities/user";
import { authRepository } from "@/domains/identity/repositories/auth.repository";
import { userRepository } from "@/domains/identity/repositories/user.repository";

const TOKEN_KEY = "slice-token";

interface AuthContextValue {
  user: Account | null;
  onChainUser: User | null;
  role: Role;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setSession: (token: string) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null);
  const [onChainUser, setOnChainUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const role: Role = user?.isAdmin ? "admin" : (onChainUser?.role ?? "regular");

  const hasRole = useCallback(
    (...roles: Role[]) => roles.includes(role),
    [role],
  );

  const setSession = useCallback((newToken: string) => {
    setToken(newToken);
    try {
      globalThis.localStorage?.setItem(TOKEN_KEY, newToken);
    } catch {}
  }, []);

  const loadAccount = useCallback(async () => {
    const account = await authRepository.getMe();
    setUser(account);
    try {
      const chainUser = await userRepository.getByWallet(account.walletAddress);
      setOnChainUser(chainUser);
    } catch {
      setOnChainUser(null);
    }
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setOnChainUser(null);
    setToken(null);
    try {
      globalThis.localStorage?.removeItem(TOKEN_KEY);
    } catch {}
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      await loadAccount();
    } catch {
      clearSession();
    }
  }, [loadAccount, clearSession]);

  const logout = useCallback(async () => {
    try {
      await authRepository.logout();
    } catch {}
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    async function init() {
      try {
        const stored = globalThis.localStorage?.getItem(TOKEN_KEY);
        if (stored) {
          setToken(stored);
          await loadAccount();
        }
      } catch {
        clearSession();
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, [loadAccount, clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        onChainUser,
        role,
        token,
        isLoading,
        isAuthenticated: !!user,
        setSession,
        logout,
        refreshUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
