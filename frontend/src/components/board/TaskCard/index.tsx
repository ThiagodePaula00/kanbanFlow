"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, GripVertical } from "lucide-react";
import { Avatar } from "@/src/components/ui/Avatar";
import { PriorityTag } from "@/src/components/ui/Badge";
import { cn, formatDueDate } from "@/src/lib/utils";
import type { Task } from "@/src/utils/task-types";

type TaskCardProps = {
  task: Task;
  onClick?: (task: Task) => void;
  overlay?: boolean;
};

export function TaskCard({ task, onClick, overlay = false }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: "task", task } });

  const style = { transform: CSS.Translate.toString(transform), transition };
  const due = formatDueDate(task.due);

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => !isDragging && onClick?.(task)}
      className={cn(
        "group cursor-grab rounded-xl border border-white/10 bg-asphalt p-3.5 shadow-lg shadow-black/10 transition-shadow duration-200 active:cursor-grabbing",
        "hover:border-white/15 hover:shadow-black/20",
        isDragging && "opacity-40",
        overlay && "rotate-2 cursor-grabbing shadow-2xl shadow-black/50",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <PriorityTag priority={task.priority} />
        <span className="flex items-center gap-1.5">
          {task.tag && (
            <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[9px] font-medium text-zinc-400">
              {task.tag}
            </span>
          )}
          <GripVertical className="size-3.5 text-zinc-600 opacity-0 transition group-hover:opacity-100" />
        </span>
      </div>

      <h3 className="mt-2.5 text-sm font-medium leading-5 text-zinc-100">
        {task.title}
      </h3>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-zinc-500">
          {task.description}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Avatar name={task.owner} id={task.initials} size="xs" />
          <span className="max-w-24 truncate text-[10px] text-zinc-400">
            {task.owner}
          </span>
        </div>
        {due && (
          <span
            className={cn(
              "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium tabular",
              due.overdue
                ? "bg-rose-950/60 text-rose-300"
                : "bg-white/5 text-zinc-400",
            )}
          >
            <CalendarDays className="size-3" /> {due.label}
          </span>
        )}
      </div>
    </article>
  );
}
