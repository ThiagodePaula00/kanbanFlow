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
    error: string | null;
  }>({ key: "", tasks: [], error: null });

  useEffect(() => {
    if (loading || !boards.length) return;

    let cancelled = false;

    Promise.allSettled(boards.map((board) => boardApi.get(board.id))).then(
      (details) => {
        if (cancelled) return;
        const all: WorkspaceTask[] = [];
        const failures: PromiseRejectedResult[] = [];

        details.forEach((result, index) => {
          if (result.status === "rejected") {
            failures.push(result);
            return;
          }
          const detail = result.value;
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

        const failure = failures[0]?.reason;
        const detailError = failures.length
          ? `Could not load ${failures.length} of ${boards.length} boards${
              failure instanceof Error ? `: ${failure.message}` : ""
            }`
          : null;
        setResult({ key: boardIds, tasks: all, error: detailError });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [boards, boardIds, loading]);

  const tasks = boards.length && result.key === boardIds ? result.tasks : [];
  const detailError = result.key === boardIds ? result.error : null;

  return {
    boards,
    tasks,
    loading: loading || (boards.length > 0 && result.key !== boardIds),
    error: error ?? detailError,
    refresh,
    createBoard: create,
    removeBoard: remove,
  };
}
