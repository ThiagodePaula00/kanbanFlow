import {
  MoreHorizontal as MoreHorizontalIcon,
  Plus as PlusIcon,
} from "lucide-react";
import { TaskCard } from "../TaskCard";
import type { Task } from "@/src/utils/task-types";

type KanbanColumnProps = {
  name: string;
  color: string;
  tasks: Task[];
  onAddTask: () => void;
  onMoveTask: (id: number | string) => void;
};

export function KanbanColumn({
  name,
  color,
  tasks,
  onAddTask,
  onMoveTask,
}: KanbanColumnProps) {
  return (
    <section className="min-w-62.5 flex-1">
      <header className="flex h-10 items-center gap-2">
        <i className={`size-2 rounded-full ${color}`} />
        <h2 className="text-xs font-semibold text-zinc-200">{name}</h2>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-zinc-400">
          {tasks.length}
        </span>
        <button
          onClick={onAddTask}
          aria-label={`Add task to ${name}`}
          className="ml-auto rounded p-1 text-zinc-500 hover:bg-white/5 hover:text-white"
        >
          <PlusIcon size={15} />
        </button>
        <button
          aria-label={`${name} options`}
          className="rounded p-1 text-zinc-500 hover:bg-white/5 hover:text-white"
        >
          <MoreHorizontalIcon size={16} />
        </button>
      </header>
      <div className="grid gap-2">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onMove={onMoveTask} />
        ))}
        <button
          onClick={onAddTask}
          className="flex h-9 items-center gap-2 rounded-lg border border-dashed border-white/15 px-3 text-left text-xs text-zinc-500 transition hover:border-emerald-600 hover:bg-emerald-950/20 hover:text-emerald-200"
        >
          <PlusIcon size={14} /> Add a task
        </button>
      </div>
    </section>
  );
}
