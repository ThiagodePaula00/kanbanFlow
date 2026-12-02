"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { authApi, cancelPendingRefresh, type User } from "@/src/lib/api";
import { connectSocket, disconnectSocket } from "@/src/lib/socket";

type Credentials = { email: string; password: string };
type Registration = Credentials & { name: string };
type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (data: Credentials) => Promise<User>;
  register: (data: Registration) => Promise<User>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // The API renews the access token from the refresh cookie on a 401, so a
    // returning visitor is signed in without typing a password again.
    authApi
      .me()
      .then((nextUser) => {
        setUser(nextUser);
        connectSocket();
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const acceptSession = useCallback(({ user: nextUser }: { user: User }) => {
    setUser(nextUser);
    connectSocket();
    return nextUser;
  }, []);

  const login = useCallback(
    async (data: Credentials) => acceptSession(await authApi.login(data)),
    [acceptSession],
  );
  const register = useCallback(
    async (data: Registration) => acceptSession(await authApi.register(data)),
    [acceptSession],
  );
  const logout = useCallback(async () => {
    // Drop any in-flight renewal first, then wait for the API to clear the
    // httpOnly cookies. Callers navigate only after this resolves, so the next
    // page cannot read a cookie that is still alive.
    cancelPendingRefresh();
    disconnectSocket();
    setUser(null);
    await authApi.logout().catch(() => undefined);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
