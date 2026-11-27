"use client";

import { useBoards } from "@/src/context/BoardsContext";

export function useWorkspace() {
  const { boards, loading, error, refresh, create, remove } = useBoards();
  return {
    boards,
    loading,
    error,
    refresh,
    createBoard: create,
    removeBoard: remove,
  };
}
