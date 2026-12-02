"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  boardApi,
  columnApi,
  taskApi,
  type Board,
  type BoardDetail,
  type Task,
} from "@/src/lib/api";
import { connectSocket } from "@/src/lib/socket";
import {
  boardColumns,
  type ActivityEntry,
  type BoardColumn,
  type BoardMember,
} from "@/src/utils/task-types";

let localId = Date.now();

type PresenceUser = {
  userId: string;
  name: string;
  initials: string;
  email: string;
};

const nextId = () => `local-${localId++}`;
const now = () => new Date().toISOString();

const toColumn = (column: BoardDetail["columns"][number]): BoardColumn => ({
  id: column.id,
  name: column.name || column.title,
  color: column.color,
  position: column.position,
});

const toMember = (member: BoardDetail["members"][number]): BoardMember => ({
  id: member.id,
  name: member.name,
  email: member.email,
  initials: member.initials,
  role: member.role,
});

/**
 * The socket echo (`task:created`) and the HTTP response carry the same task:
 * the optimistic card is replaced by an entity that may already be in state.
 */
const withoutDuplicates = (items: Task[]) => {
  const seen = new Set<string>();
  return items.filter((task) => {
    const id = String(task.id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

/**
 * Board state that is optimistic first: the UI updates immediately and the
 * call to the NestJS API happens in the background. If the request fails, the
 * change is kept for the current session.
 */
export function useBoard(boardId?: string) {
  const [board, setBoard] = useState<Board | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [columns, setColumns] = useState<BoardColumn[]>(boardColumns);
  const [members, setMembers] = useState<BoardMember[]>([]);
  const [presence, setPresence] = useState<{
    boardId: string;
    users: PresenceUser[];
  }>({ boardId: "", users: [] });
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(Boolean(boardId));
  const [error, setError] = useState<string | null>(null);

  const log = useCallback((message: string) => {
    setActivity((current) =>
      [{ id: nextId(), message, at: now() }, ...current].slice(0, 80),
    );
  }, []);

  const applyDetail = useCallback((detail: BoardDetail) => {
    setBoard(detail.board);
    setColumns(detail.columns.map(toColumn));
    setTasks(detail.tasks);
    setMembers(detail.members.map(toMember));
    if (detail.activity) {
      setActivity(
        detail.activity.map((entry) => ({
          id: entry.id,
          message: entry.message,
          at: entry.at,
          user: entry.user ?? null,
        })),
      );
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!boardId) return;
    try {
      applyDetail(await boardApi.get(boardId));
    } catch {
      /* Keep the current state when the API is unavailable. */
    }
  }, [boardId, applyDetail]);

  useEffect(() => {
    if (!boardId) return;

    let active = true;
    boardApi
      .get(boardId)
      .then((detail) => {
        if (active) applyDetail(detail);
      })
      .catch((cause) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "Could not load board",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [boardId, applyDetail]);

  useEffect(() => {
    if (!boardId) return;

    const socket = connectSocket();

    const joinBoard = () => socket.emit("board:join", boardId);
    const syncPresence = (users: PresenceUser[]) =>
      setPresence({ boardId, users });
    const addPresentUser = (user: PresenceUser) =>
      setPresence((current) => {
        const users = current.boardId === boardId ? current.users : [];
        return users.some((present) => present.userId === user.userId)
          ? current
          : { boardId, users: [...users, user] };
      });
    const removePresentUser = ({ userId }: { userId: string }) =>
      setPresence((current) => ({
        boardId,
        users: (current.boardId === boardId ? current.users : []).filter(
          (user) => user.userId !== userId,
        ),
      }));
    const clearPresence = () => setPresence({ boardId, users: [] });

    const upsert = (task: Task) =>
      setTasks((current) => {
        const index = current.findIndex(
          (item) => String(item.id) === String(task.id),
        );
        if (index === -1) return [...current, task];
        const next = [...current];
        next[index] = task;
        return withoutDuplicates(next);
      });
    const remove = ({ id }: { id: Task["id"] }) =>
      setTasks((current) => current.filter((task) => task.id !== id));
    const reorder = (ordered: Task[]) => {
      const byId = new Map(ordered.map((task) => [String(task.id), task]));
      setTasks((current) =>
        current.map((task) => byId.get(String(task.id)) ?? task),
      );
    };
    const onActivity = (entry: ActivityEntry) => {
      // Guard against events for another board leaking into this feed.
      if (entry.boardId && entry.boardId !== boardId) return;
      setActivity((current) => [entry, ...current].slice(0, 80));
    };

    socket.on("task:created", upsert);
    socket.on("task:updated", upsert);
    socket.on("task:moved", upsert);
    socket.on("tasks:reordered", reorder);
    socket.on("task:deleted", remove);
    socket.on("presence:sync", syncPresence);
    socket.on("presence:join", addPresentUser);
    socket.on("presence:leave", removePresentUser);
    socket.on("disconnect", clearPresence);
    socket.on("activity:created", onActivity);
    socket.on("column:created", refresh);
    socket.on("column:updated", refresh);
    socket.on("column:deleted", refresh);
    socket.on("connect", joinBoard);
    if (socket.connected) joinBoard();

    return () => {
      if (socket.connected) socket.emit("board:leave", boardId);
      socket.off("task:created", upsert);
      socket.off("task:updated", upsert);
      socket.off("task:moved", upsert);
      socket.off("tasks:reordered", reorder);
      socket.off("task:deleted", remove);
      socket.off("presence:sync", syncPresence);
      socket.off("presence:join", addPresentUser);
      socket.off("presence:leave", removePresentUser);
      socket.off("disconnect", clearPresence);
      socket.off("activity:created", onActivity);
      socket.off("column:created", refresh);
      socket.off("column:updated", refresh);
      socket.off("column:deleted", refresh);
      socket.off("connect", joinBoard);
    };
  }, [boardId, refresh]);

  const createTask = useCallback(
    async (data: Partial<Task>) => {
      const column = data.column ?? columns[0]?.name ?? "To do";
      const columnId =
        data.columnId ?? columns.find((item) => item.name === column)?.id;
      const member = members.find((item) => item.name === data.owner);
      const localTask: Task = {
        id: nextId(),
        title: data.title?.trim() || "Untitled task",
        description: data.description ?? null,
        priority: data.priority ?? "Medium",
        owner: data.owner ?? "Unassigned",
        initials: data.initials ?? member?.initials ?? "—",
        due: data.due ?? "",
        column,
        columnId,
        assigneeId: data.assigneeId ?? member?.id ?? null,
        position: Date.now(),
      };

      setTasks((current) => [...current, localTask]);
      log(`You added “${localTask.title}” to ${column}`);
      toast.success("Task created");

      if (!boardId) return localTask;

      try {
        const saved = await taskApi.create(boardId, {
          title: localTask.title,
          description: localTask.description,
          priority: localTask.priority,
          due: localTask.due,
          columnId: localTask.columnId,
          column,
          assigneeId: localTask.assigneeId ?? undefined,
        });
        setTasks((current) =>
          withoutDuplicates(
            current.map((task) =>
              String(task.id) === String(localTask.id) ? saved : task,
            ),
          ),
        );
        return saved;
      } catch {
        return localTask;
      }
    },
    [boardId, columns, members, log],
  );

  const updateTask = useCallback(
    async (taskId: Task["id"], data: Partial<Task>) => {
      const previous = tasks.find((task) => task.id === taskId);
      if (!previous) return;

      const columnId =
        data.columnId ??
        columns.find((item) => item.name === (data.column ?? previous.column))
          ?.id;
      const member = members.find((item) => item.name === data.owner);
      const next: Task = { ...previous, ...data, columnId };

      setTasks((current) =>
        current.map((task) => (task.id === taskId ? next : task)),
      );
      log(`You updated “${next.title}”`);
      toast.success("Task updated");

      if (!boardId) return;

      try {
        const saved = await taskApi.update(boardId, taskId, {
          title: next.title,
          description: next.description,
          priority: next.priority,
          due: next.due,
          columnId,
          owner: next.owner,
          assigneeId: member?.id ?? null,
        });
        setTasks((current) =>
          current.map((task) => (task.id === taskId ? saved : task)),
        );
      } catch {
        /* Local-first: keep the optimistic value. */
      }
    },
    [boardId, tasks, columns, members, log],
  );

  const deleteTask = useCallback(
    async (taskId: Task["id"]) => {
      const previous = tasks.find((task) => task.id === taskId);
      setTasks((current) => current.filter((task) => task.id !== taskId));
      if (previous) log(`You deleted “${previous.title}”`);
      toast.success("Task deleted");

      if (!boardId) return;

      try {
        await taskApi.remove(boardId, taskId);
      } catch {
        /* Local-first: the task is already gone from this session. */
      }
    },
    [boardId, tasks, log],
  );

  const moveTask = useCallback(
    async (taskId: Task["id"], column: string, index: number) => {
      const previous = tasks.find((task) => task.id === taskId);
      if (!previous) return;

      const currentTarget = tasks
        .filter((task) => task.column === column && task.id !== taskId)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const sourceIndex =
        previous.column === column
          ? tasks
              .filter((task) => task.column === column)
              .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
              .findIndex((task) => task.id === taskId)
          : -1;
      const targetIndex = Math.max(0, Math.min(index, currentTarget.length));
      if (previous.column === column && sourceIndex === targetIndex) return;

      const reordered = [...currentTarget];
      reordered.splice(targetIndex, 0, previous);
      const columnId = columns.find((item) => item.name === column)?.id;
      const positions = new Map(
        reordered.map((task, position) => [
          task.id,
          {
            ...task,
            column,
            columnId,
            position: (position + 1) * 1000,
          },
        ]),
      );
      setTasks((current) =>
        current.map((task) => positions.get(task.id) ?? task),
      );
      log(`You moved “${previous.title}” to ${column}`);

      if (!boardId) return;

      try {
        const saved = await taskApi.move(boardId, taskId, {
          column,
          columnId,
          index: targetIndex,
        });
        setTasks((current) =>
          current.map((task) => (task.id === taskId ? saved : task)),
        );
      } catch {
        /* Local-first: keep the optimistic move. */
      }
    },
    [boardId, tasks, columns, log],
  );

  const addColumn = useCallback(
    async (title: string) => {
      const name = title.trim();
      if (!name) return;
      if (columns.some((column) => column.name === name)) return;

      const localColumn: BoardColumn = {
        id: nextId(),
        name,
        color: "bg-plum",
        position: columns.length * 1000 + 1000,
      };
      setColumns((current) => [...current, localColumn]);
      log(`You added the column “${name}”`);
      toast.success("Column added");

      if (!boardId) return;

      try {
        const saved = await columnApi.create(boardId, { title: name });
        setColumns((current) =>
          current.map((column) =>
            column.id === localColumn.id ? toColumn(saved) : column,
          ),
        );
      } catch {
        toast.error("Column kept in this session only");
      }
    },
    [boardId, columns, log],
  );

  const renameColumn = useCallback(
    async (previous: string, title: string) => {
      const name = title.trim();
      if (!name || name === previous) return;
      const column = columns.find((item) => item.name === previous);

      setColumns((current) =>
        current.map((item) =>
          item.name === previous ? { ...item, name } : item,
        ),
      );
      setTasks((current) =>
        current.map((task) =>
          task.column === previous ? { ...task, column: name } : task,
        ),
      );
      log(`You renamed the column “${previous}” to “${name}”`);

      if (!boardId || !column || column.id.startsWith("local-")) return;

      try {
        const saved = await columnApi.update(boardId, column.id, {
          title: name,
        });
        setColumns((current) =>
          current.map((item) =>
            item.id === column.id ? toColumn(saved) : item,
          ),
        );
      } catch {
        toast.error("Rename kept in this session only");
      }
    },
    [boardId, columns, log],
  );

  const deleteColumn = useCallback(
    async (name: string) => {
      const column = columns.find((item) => item.name === name);
      setColumns((current) => current.filter((item) => item.name !== name));
      setTasks((current) => current.filter((task) => task.column !== name));
      log(`You deleted the column “${name}”`);
      toast.success("Column deleted");

      if (!boardId || !column || column.id.startsWith("local-")) return;

      try {
        await columnApi.remove(boardId, column.id);
      } catch {
        toast.error("Delete kept in this session only");
      }
    },
    [boardId, columns, log],
  );

  const moveColumn = useCallback(
    async (columnId: string, index: number) => {
      const ordered = [...columns].sort(
        (a, b) => (a.position ?? 0) - (b.position ?? 0),
      );
      const fromIndex = ordered.findIndex((column) => column.id === columnId);
      if (fromIndex === -1) return;
      const [moving] = ordered.splice(fromIndex, 1);
      const targetIndex = Math.max(0, Math.min(index, ordered.length));
      if (fromIndex === targetIndex) return;
      ordered.splice(targetIndex, 0, moving);

      const positioned = ordered.map((column, position) => ({
        ...column,
        position: (position + 1) * 1000,
      }));
      setColumns(positioned);

      if (!boardId || moving.id.startsWith("local-")) return;
      try {
        const saved = await columnApi.move(boardId, columnId, targetIndex);
        setColumns(saved.map(toColumn));
      } catch {
        toast.error("Column order kept in this session only");
      }
    },
    [boardId, columns],
  );

  return {
    board,
    tasks,
    columns,
    members,
    presentUsers: presence.boardId === boardId ? presence.users : [],
    activity,
    loading,
    error,
    refresh,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    addColumn,
    renameColumn,
    deleteColumn,
    moveColumn,
  };
}
