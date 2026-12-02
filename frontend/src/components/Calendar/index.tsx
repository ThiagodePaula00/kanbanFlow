"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  CalendarDays as CalendarDaysIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "lucide-react";
import { CommandMenu } from "@/src/components/CommandMenu";
import { WorkspaceShell } from "@/src/components/Workspace/WorkspaceShell";
import { useWorkspace, type WorkspaceTask } from "@/src/hooks/useWorkspace";
import { cn, PRIORITIES, priorityMeta } from "@/src/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Due dates are stored as `yyyy-MM-dd`; parse at noon to avoid timezone drift. */
const dueKey = (task: WorkspaceTask) => {
  if (!task.due) return null;
  const value = new Date(`${task.due.slice(0, 10)}T12:00:00`);
  return Number.isNaN(value.getTime()) ? null : format(value, "yyyy-MM-dd");
};

export function CalendarView() {
  const router = useRouter();
  const { tasks, loading, error, refresh } = useWorkspace();
  const [cursor, setCursor] = useState(() => new Date());
  const [commandOpen, setCommandOpen] = useState(false);

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
    const gridEnd = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [cursor]);

  const byDay = useMemo(() => {
    const map: Record<string, WorkspaceTask[]> = {};
    for (const task of tasks) {
      const key = dueKey(task);
      if (!key) continue;
      (map[key] ||= []).push(task);
    }
    return map;
  }, [tasks]);

  const datedTasks = useMemo(
    () => tasks.filter((task) => dueKey(task) !== null),
    [tasks],
  );

  const monthCount = useMemo(
    () =>
      datedTasks.filter((task) => {
        const key = dueKey(task);
        if (!key) return false;
        return isSameMonth(new Date(`${key}T12:00:00`), cursor);
      }).length,
    [datedTasks, cursor],
  );

  const openTask = (task: WorkspaceTask) => {
    if (task.boardId) router.push(`/board/${task.boardId}`);
  };

  return (
    <WorkspaceShell section="Calendar" onSearch={() => setCommandOpen(true)}>
      <section>
        <p className="flex items-center gap-2 text-[10px] font-semibold tracking-widest text-zinc-500">
          <i className="size-1.5 rounded-full bg-emerald-400" />
          SCHEDULE <span>·</span> TASKS BY DUE DATE
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Calendar
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Every task with a due date, across your boards.
        </p>
      </section>

      {error ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-rose-200">
              Couldn&apos;t load the calendar
            </p>
            <p className="mt-0.5 text-xs text-rose-200/70">{error}</p>
          </div>
          <button
            onClick={() => void refresh()}
            className="inline-flex h-9 items-center rounded-lg border border-white/10 px-3 text-xs text-zinc-200 transition hover:bg-white/5"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-white">
          {format(cursor, "MMMM yyyy")}
        </h2>
        <span className="rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-semibold tabular text-zinc-400">
          {monthCount} due
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setCursor(new Date())}
            className="inline-flex h-9 items-center rounded-lg border border-white/10 text-xs text-zinc-300 transition hover:bg-white/5 px-3"
          >
            Today
          </button>
          <button
            onClick={() => setCursor((current) => subMonths(current, 1))}
            aria-label="Previous month"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 transition hover:bg-white/5"
          >
            <ChevronLeftIcon size={15} />
          </button>
          <button
            onClick={() => setCursor((current) => addMonths(current, 1))}
            aria-label="Next month"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 transition hover:bg-white/5"
          >
            <ChevronRightIcon size={15} />
          </button>
        </div>
      </div>

      <section className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-zinc-900/70">
        <div className="grid grid-cols-7 border-b border-white/10 bg-white/[0.02]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
            >
              <span className="hidden sm:inline">{day}</span>
              <span className="sm:hidden">{day[0]}</span>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="skeleton h-140" />
        ) : !error && datedTasks.length === 0 ? (
          <div className="grid min-h-72 place-items-center px-6 text-center">
            <div>
              <p className="text-sm font-medium text-white">
                No tasks with due dates
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Tasks with a due date will appear on the calendar.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const items = byDay[key] ?? [];
              const inMonth = isSameMonth(day, cursor);

              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-24 border-b border-r border-white/8 p-1.5 last:border-r-0 [&:nth-child(7n)]:border-r-0 sm:min-h-28 sm:p-2",
                    !inMonth && "bg-black/20",
                  )}
                >
                  <div className="mb-1.5 flex justify-end">
                    <span
                      className={cn(
                        "grid size-6 place-items-center rounded-full text-[11px] font-semibold tabular",
                        isToday(day)
                          ? "bg-emerald-600 text-white"
                          : inMonth
                            ? "text-zinc-200"
                            : "text-zinc-600",
                      )}
                    >
                      {format(day, "d")}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {items.slice(0, 3).map((task) => {
                      const title = task.boardTitle
                        ? `${task.title} · ${task.boardTitle}`
                        : task.title;
                      const dot = (
                        <span
                          className="size-1.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: priorityMeta(task.priority).color,
                          }}
                        />
                      );

                      return task.boardId ? (
                        <Link
                          key={task.id}
                          href={`/board/${task.boardId}`}
                          title={title}
                          className="flex items-center gap-1.5 rounded-md bg-white/5 px-1.5 py-1 text-[10px] font-medium text-zinc-300 transition hover:bg-white/10"
                        >
                          {dot}
                          <span className="truncate">{task.title}</span>
                        </Link>
                      ) : (
                        <span
                          key={task.id}
                          title={title}
                          className="flex items-center gap-1.5 rounded-md bg-white/5 px-1.5 py-1 text-[10px] font-medium text-zinc-300"
                        >
                          {dot}
                          <span className="truncate">{task.title}</span>
                        </span>
                      );
                    })}
                    {items.length > 3 && (
                      <p className="px-1.5 text-[9px] font-medium text-zinc-500">
                        +{items.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-2 text-[10px] text-zinc-500">
          <CalendarDaysIcon size={13} /> Dot color = priority
        </span>
        {PRIORITIES.map((priority) => (
          <span
            key={priority.value}
            className="flex items-center gap-1.5 text-[10px] text-zinc-500"
          >
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: priority.color }}
            />
            {priority.label}
          </span>
        ))}
      </div>

      <CommandMenu
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        tasks={tasks}
        onTaskSelect={openTask}
      />
    </WorkspaceShell>
  );
}
