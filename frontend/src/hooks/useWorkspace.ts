"use client";

import { useEffect, useState } from "react";
import { useBoards } from "@/src/context/BoardsContext";
import { boardApi, type Task } from "@/src/lib/api";

export type WorkspaceTask = Task & {
  boardId?: string;
  boardTitle?: string;
  boardColor?: string | null;
};

/**
 * Aggregates every board the user can see into a single list of tasks tagged
 * with their board, so cross-board views (like the calendar) can use one
 * source. Built from the existing board detail endpoint.
 */
export function useWorkspace() {
  const { boards, loading, error, refresh, create, remove } = useBoards();
  const boardIds = boards.map((board) => board.id).join(",");
  const [result, setResult] = useState<{
    key: string;
    tasks: WorkspaceTask[];
  }>({ key: "", tasks: [] });

  useEffect(() => {
    if (loading || !boards.length) return;

    let cancelled = false;

    Promise.all(boards.map((board) => boardApi.get(board.id).catch(() => null)))
      .then((details) => {
        if (cancelled) return;
        const all: WorkspaceTask[] = [];

        details.forEach((detail, index) => {
          if (!detail) return;
          const board = detail.board ?? boards[index];
          for (const task of detail.tasks ?? []) {
            all.push({
              ...task,
              boardId: task.boardId ?? board.id,
              boardTitle: board.title,
              boardColor: board.color ?? null,
            });
          }
        });

        setResult({ key: boardIds, tasks: all });
      })
      .catch(() => {
        if (!cancelled) setResult({ key: boardIds, tasks: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [boards, boardIds, loading]);

  const tasks = boards.length && result.key === boardIds ? result.tasks : [];

  return {
    boards,
    tasks,
    loading: loading || (boards.length > 0 && result.key !== boardIds),
    error,
    refresh,
    createBoard: create,
    removeBoard: remove,
  };
}
