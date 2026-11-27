"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { boardApi, taskApi, type Board, type Task } from "@/src/lib/api";
import { connectSocket } from "@/src/lib/socket";
import {
  boardColumns,
  boardMembers,
  initialActivity,
  initialTasks,
  type ActivityEntry,
  type BoardColumn,
  type BoardMember,
} from "@/src/utils/task-types";

let localId = Date.now();

const nextId = () => `local-${localId++}`;
const now = () => new Date().toISOString();

export function useBoard(boardId: string) {
  const [board, setBoard] = useState<Board | null>(null);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [columns, setColumns] = useState<BoardColumn[]>(boardColumns);
  const [members] = useState<BoardMember[]>(boardMembers);
  const [activity, setActivity] = useState<ActivityEntry[]>(initialActivity);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const log = useCallback((message: string) => {
    setActivity((current) =>
      [{ id: nextId(), message, at: now() }, ...current].slice(0, 80),
    );
  }, []);

  useEffect(() => {
    let active = true;
    boardApi
      .get(boardId)
      .then((result) => {
        if (!active) return;
        setBoard(result.board);
        if (Array.isArray(result.tasks) && result.tasks.length > 0) {
          setTasks(result.tasks);
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Could not load board",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [boardId]);

  useEffect(() => {
    const socket = connectSocket();
    socket.emit("board:join", boardId);
    const upsert = (task: Task) =>
      setTasks((current) =>
        current.some((item) => item.id === task.id)
          ? current.map((item) => (item.id === task.id ? task : item))
          : [...current, task],
      );
    const remove = ({ id }: { id: Task["id"] }) =>
      setTasks((current) => current.filter((task) => task.id !== id));
    socket.on("task:created", upsert);
    socket.on("task:updated", upsert);
    socket.on("task:moved", upsert);
    socket.on("task:deleted", remove);
    return () => {
      socket.emit("board:leave", boardId);
      socket.off("task:created", upsert);
      socket.off("task:updated", upsert);
      socket.off("task:moved", upsert);
      socket.off("task:deleted", remove);
    };
  }, [boardId]);

  const createTask = useCallback(
    async (data: Partial<Task>) => {
      const column = data.column ?? columns[0]?.name ?? "To do";
      const localTask: Task = {
        id: nextId(),
        title: data.title?.trim() || "Untitled task",
        description: data.description ?? null,
        tag: data.tag ?? "Product",
        priority: data.priority ?? "Medium",
        owner: data.owner ?? "Alex Morgan",
        initials: data.initials ?? "AM",
        due: data.due ?? "",
        column,
        position: Date.now(),
      };
      setTasks((current) => [...current, localTask]);
      log(`You added “${localTask.title}” to ${column}`);
      toast.success("Task created");
      try {
        const saved = await taskApi.create(boardId, localTask);
        if (saved?.title) {
          setTasks((current) =>
            current.map((task) => (task.id === localTask.id ? saved : task)),
          );
        }
        return saved ?? localTask;
      } catch {
        return localTask;
      }
    },
    [boardId, columns, log],
  );

  const updateTask = useCallback(
    async (taskId: Task["id"], data: Partial<Task>) => {
      const previous = tasks.find((task) => task.id === taskId);
      if (!previous) return;
      const next = { ...previous, ...data };
      setTasks((current) =>
        current.map((task) => (task.id === taskId ? next : task)),
      );
      log(`You updated “${next.title}”`);
      toast.success("Task updated");
      try {
        const saved = await taskApi.update(boardId, taskId, data);
        if (saved?.title) {
          setTasks((current) =>
            current.map((task) => (task.id === taskId ? saved : task)),
          );
        }
      } catch {
        /* Local-first: keep the optimistic value if the API is unavailable. */
      }
    },
    [boardId, tasks, log],
  );

  const deleteTask = useCallback(
    async (taskId: Task["id"]) => {
      const previous = tasks.find((task) => task.id === taskId);
      setTasks((current) => current.filter((task) => task.id !== taskId));
      if (previous) log(`You deleted “${previous.title}”`);
      toast.success("Task deleted");
      try {
        await taskApi.remove(boardId, taskId);
      } catch {
        /* Local-first: the task is already gone from this session. */
      }
    },
    [boardId, tasks, log],
  );

  const moveTask = useCallback(
    async (taskId: Task["id"], column: string) => {
      const previous = tasks.find((task) => task.id === taskId);
      if (!previous || previous.column === column) return;
      setTasks((current) =>
        current.map((task) => (task.id === taskId ? { ...task, column } : task)),
      );
      log(`You moved “${previous.title}” to ${column}`);
      try {
        const saved = await taskApi.move(boardId, taskId, column);
        if (saved?.title) {
          setTasks((current) =>
            current.map((task) =>
              task.id === taskId ? { ...saved, column } : task,
            ),
          );
        }
      } catch {
        /* Local-first: keep the optimistic move. */
      }
    },
    [boardId, tasks, log],
  );

  const addColumn = useCallback(
    (title: string) => {
      const name = title.trim();
      if (!name) return;
      setColumns((current) =>
        current.some((column) => column.name === name)
          ? current
          : [...current, { name, color: "bg-plum" }],
      );
      log(`You added the column “${name}”`);
      toast.success("Column added");
    },
    [log],
  );

  const renameColumn = useCallback(
    (previous: string, title: string) => {
      const name = title.trim();
      if (!name || name === previous) return;
      setColumns((current) =>
        current.map((column) =>
          column.name === previous ? { ...column, name } : column,
        ),
      );
      setTasks((current) =>
        current.map((task) =>
          task.column === previous ? { ...task, column: name } : task,
        ),
      );
      log(`You renamed the column “${previous}” to “${name}”`);
    },
    [log],
  );

  const deleteColumn = useCallback(
    (name: string) => {
      setColumns((current) => current.filter((column) => column.name !== name));
      setTasks((current) => current.filter((task) => task.column !== name));
      log(`You deleted the column “${name}”`);
      toast.success("Column deleted");
    },
    [log],
  );

  return {
    board,
    tasks,
    columns,
    members,
    activity,
    loading,
    error,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    addColumn,
    renameColumn,
    deleteColumn,
  };
}
