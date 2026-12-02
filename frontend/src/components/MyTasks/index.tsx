"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  CircleDot,
  ListFilter,
  RefreshCcw,
} from "lucide-react";
import { format } from "date-fns";
import { CommandMenu } from "@/src/components/CommandMenu";
import { WorkspaceShell } from "@/src/components/Workspace/WorkspaceShell";
import { useAuth } from "@/src/context/AuthContext";
import { useWorkspace, type WorkspaceTask } from "@/src/hooks/useWorkspace";
import { priorityMeta } from "@/src/lib/utils";

const dueLabel = (task: WorkspaceTask) => {
  if (!task.due) return "No due date";
  const date = new Date(`${task.due.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? "No due date"
    : format(date, "MMM d, yyyy");
};

export function MyTasksView() {
  const router = useRouter();
  const { user } = useAuth();
  const { tasks, loading, error, refresh } = useWorkspace();
  const [commandOpen, setCommandOpen] = useState(false);

  const myTasks = useMemo(
    () => tasks.filter((task) => task.assigneeId === user?.id),
    [tasks, user?.id],
  );

  const sortedTasks = useMemo(
    () =>
      [...myTasks].sort((a, b) => {
        const aDue = a.due
          ? new Date(`${a.due.slice(0, 10)}T12:00:00`).getTime()
          : Infinity;
        const bDue = b.due
          ? new Date(`${b.due.slice(0, 10)}T12:00:00`).getTime()
          : Infinity;
        return aDue - bDue;
      }),
    [myTasks],
  );

  return (
    <WorkspaceShell section="My tasks" onSearch={() => setCommandOpen(true)}>
      <section>
        <p className="flex items-center gap-2 text-[10px] font-semibold tracking-widest text-zinc-500">
          <i className="size-1.5 rounded-full bg-emerald-400" />
          PERSONAL QUEUE <span>·</span> ASSIGNED TO YOU
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          My Tasks
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Tasks assigned to you across your boards.
        </p>
      </section>

      {error ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-rose-200">
              Couldn&apos;t load tasks
            </p>
            <p className="mt-0.5 text-xs text-rose-200/70">{error}</p>
          </div>
          <button
            onClick={() => void refresh()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-zinc-200 transition hover:bg-white/5"
          >
            <RefreshCcw size={13} /> Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-6 space-y-3" aria-label="Loading tasks">
          {[0, 1, 2].map((item) => (
            <div key={item} className="skeleton h-20 rounded-xl" />
          ))}
        </div>
      ) : !error && sortedTasks.length === 0 ? (
        <section className="mt-6 grid min-h-72 place-items-center rounded-xl border border-dashed border-white/10 bg-zinc-900/40 px-6 text-center">
          <div>
            <CheckCircle2 className="mx-auto size-8 text-emerald-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              No assigned tasks
            </h2>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              Tasks assigned to you will appear here across all of your boards.
            </p>
          </div>
        </section>
      ) : (
        <section className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-zinc-900/70">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <p className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
              <ListFilter size={14} /> {sortedTasks.length} task
              {sortedTasks.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="divide-y divide-white/8">
            {sortedTasks.map((task) => (
              <Link
                key={`${task.boardId ?? "board"}-${task.id}`}
                href={task.boardId ? `/board/${task.boardId}` : "#"}
                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-white/[0.03] sm:flex-row sm:items-center"
              >
                <span
                  className="mt-1 size-2 shrink-0 rounded-full sm:mt-0"
                  style={{ backgroundColor: priorityMeta(task.priority).color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {task.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                    <CircleDot size={12} /> {task.column}
                    {task.boardTitle ? <span>· {task.boardTitle}</span> : null}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-500 sm:min-w-36 sm:justify-end">
                  <CalendarDays size={13} /> {dueLabel(task)}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CommandMenu
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        tasks={tasks}
        onTaskSelect={(task) => {
          if (task.boardId) router.push(`/board/${task.boardId}`);
        }}
      />
    </WorkspaceShell>
  );
}
