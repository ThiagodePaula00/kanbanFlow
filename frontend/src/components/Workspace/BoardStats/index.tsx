import {
  Activity as ActivityIcon,
  Check as CheckIcon,
  LayoutGrid as LayoutGridIcon,
} from "lucide-react";
import type { Task } from "@/src/utils/task-types";

export function BoardStats({ tasks }: { tasks: Task[] }) {
  const inProgress = tasks.filter(
    (task) => task.column.trim().toLowerCase() === "in progress",
  ).length;
  const completed = tasks.filter(
    (task) => task.column.trim().toLowerCase() === "done",
  ).length;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;
  const stats = [
    {
      label: "TOTAL TASKS",
      value: tasks.length,
      icon: LayoutGridIcon,
      color: "text-emerald-300 bg-emerald-950/70",
    },
    {
      label: "IN PROGRESS",
      value: inProgress,
      icon: ActivityIcon,
      color: "text-amber-300 bg-amber-950/70",
    },
    {
      label: "COMPLETED",
      value: completed,
      icon: CheckIcon,
      color: "text-emerald-300 bg-emerald-950/70",
    },
  ];
  return (
    <section className="mt-5 flex flex-wrap items-center gap-6 rounded-xl border border-white/10 bg-zinc-900/70 p-4 sm:gap-10">
      {stats.map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="flex items-center gap-2.5">
          <span
            className={`grid size-8 place-items-center rounded-lg ${color}`}
          >
            <Icon size={15} />
          </span>
          <span>
            <small className="block text-[9px] font-semibold tracking-wider text-zinc-500">
              {label}
            </small>
            <strong className="mt-1 block text-sm text-white">{value}</strong>
          </span>
        </div>
      ))}
      <div className="ml-auto min-w-36 flex-1 sm:max-w-52">
        <div className="mb-2 flex justify-between text-[9px] font-semibold tracking-wider text-zinc-500">
          <span>PROJECT PROGRESS</span>
          <strong className="text-emerald-300">{progress}%</strong>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </section>
  );
}
