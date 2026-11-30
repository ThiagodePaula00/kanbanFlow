import {
  AlignLeft as AlignLeftIcon,
  CalendarDays as CalendarDaysIcon,
  MoreHorizontal as MoreHorizontalIcon,
} from "lucide-react";
import { format } from "date-fns";
import type { Task } from "@/src/utils/task-types";

type TaskCardProps = { task: Task; onMove: (id: number | string) => void };

const tagColors: Record<NonNullable<Task["tag"]>, string> = {
  Product: "bg-brand/20 text-matcha",
  Marketing: "bg-orange-950 text-orange-200",
  Engineering: "bg-brand/20 text-matcha",
  Design: "bg-amber-950 text-amber-200",
};

const avatarColors: Record<string, string> = {
  AM: "bg-emerald-950 text-emerald-200",
  JL: "bg-orange-950 text-orange-200",
  SK: "bg-emerald-950 text-emerald-200",
  TR: "bg-cyan-950 text-cyan-200",
};

export function TaskCard({ task, onMove }: TaskCardProps) {
  return (
    <article className="rounded-xl border border-white/10 bg-asphalt/80 p-3 shadow-lg shadow-black/10">
      <div className="flex items-center justify-between">
        <span
          className={`rounded-md px-2 py-1 text-[10px] font-medium ${tagColors[task.tag ?? "Product"]}`}
        >
          {task.tag ?? "Task"}
        </span>
        <button
          aria-label="Move task to next column"
          className="rounded p-1 text-zinc-500 hover:bg-white/5 hover:text-white"
          onClick={() => onMove(task.id)}
        >
          <MoreHorizontalIcon size={16} />
        </button>
      </div>
      <h3 className="mt-2 min-h-10 text-sm font-medium leading-5 text-zinc-100">
        {task.title}
      </h3>
      <div className="flex items-center gap-3 text-[10px] text-zinc-400">
        <span className="flex items-center gap-1">
          <i
            className={`size-1.5 rounded-full ${task.priority === "High" ? "bg-rose-400" : task.priority === "Medium" ? "bg-amber-400" : "bg-emerald-400"}`}
          />
          {task.priority}
        </span>
        <span className="flex items-center gap-1">
          <CalendarDaysIcon size={12} />
          {format(new Date(`${task.due}T12:00:00`), "MMM d")}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2 text-[10px] text-zinc-400">
        <span
          className={`grid size-5 place-items-center rounded-full text-[8px] font-semibold ${avatarColors[task.initials] ?? "bg-zinc-700 text-white"}`}
        >
          {task.initials}
        </span>
        <span>{task.owner}</span>
        <button
          aria-label="Task details"
          className="ml-auto text-zinc-500 hover:text-white"
        >
          <AlignLeftIcon size={14} />
        </button>
      </div>
    </article>
  );
}
