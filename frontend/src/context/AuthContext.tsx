"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  authApi,
  clearToken,
  getToken,
  setToken,
  type User,
} from "@/src/lib/api";
import { connectSocket, disconnectSocket } from "@/src/lib/socket";

type Credentials = { email: string; password: string };
type Registration = Credentials & { name: string };
type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (data: Credentials) => Promise<User>;
  register: (data: Registration) => Promise<User>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(setUser)
      .then(connectSocket)
      .catch(clearToken)
      .finally(() => setLoading(false));
  }, []);

  const acceptSession = useCallback(
    ({ user: nextUser, token }: { user: User; token: string }) => {
      setToken(token);
      setUser(nextUser);
      connectSocket();
      return nextUser;
    },
    [],
  );

  const login = useCallback(
    async (data: Credentials) => acceptSession(await authApi.login(data)),
    [acceptSession],
  );
  const register = useCallback(
    async (data: Registration) => acceptSession(await authApi.register(data)),
    [acceptSession],
  );
  const logout = useCallback(() => {
    clearToken();
    disconnectSocket();
    setUser(null);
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
