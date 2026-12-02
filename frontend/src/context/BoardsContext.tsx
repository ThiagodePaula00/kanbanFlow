"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { boardApi, type Board } from "@/src/lib/api";
import { useAuth } from "./AuthContext";

type BoardsContextValue = {
  boards: Board[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  create: (data: { title: string; description?: string }) => Promise<Board>;
  remove: (id: string) => Promise<void>;
};

const BoardsContext = createContext<BoardsContextValue | null>(null);

export function BoardsProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setBoards(await boardApi.list());
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load boards",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    boardApi
      .list()
      .then((result) => {
        if (!active) return;
        setBoards(result);
        setError(null);
      })
      .catch((cause) => {
        if (!active) return;
        setError(
          cause instanceof Error ? cause.message : "Could not load boards",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const create = useCallback(
    async (data: { title: string; description?: string }) => {
      const board = await boardApi.create(data);
      setBoards((current) => [board, ...current]);
      return board;
    },
    [],
  );

  const remove = useCallback(async (id: string) => {
    await boardApi.remove(id);
    setBoards((current) => current.filter((board) => board.id !== id));
  }, []);

  return (
    <BoardsContext.Provider
      value={{
        boards: user ? boards : [],
        loading: authLoading || loading,
        error: user ? error : null,
        refresh,
        create,
        remove,
      }}
    >
      {children}
    </BoardsContext.Provider>
  );
}

export function useBoards() {
  const value = useContext(BoardsContext);
  if (!value) throw new Error("useBoards must be used inside BoardsProvider");
  return value;
}
