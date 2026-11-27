import {
  CheckCircle2 as CheckCircleIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";

const tasks = [
  { title: "Design checkout UI", color: "bg-sky-400" },
  { title: "Integrate payments", color: "bg-rose-400" },
  { title: "Write API tests", color: "bg-emerald-400" },
];

export default function AIGeneratedTasks() {
  return (
    <article className="rounded-3xl border border-white/10 bg-asphalt p-5 shadow-2xl shadow-black/20 sm:col-span-3">
      <div className="flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-emerald-700 to-emerald-900 text-white">
          <SparklesIcon size={14} />
        </span>
        <span className="text-sm font-semibold text-white">AI generated</span>
      </div>
      <div className="mt-3 grid gap-2">
        {tasks.map((task) => (
          <div
            key={task.title}
            className="flex items-center gap-2 rounded-xl border border-white/5 bg-zinc-800 px-2.5 py-2"
          >
            <i className={`size-1.5 shrink-0 rounded-full ${task.color}`} />
            <span className="flex-1 truncate text-xs font-medium text-zinc-200">
              {task.title}
            </span>
            <CheckCircleIcon size={14} className="text-emerald-400" />
          </div>
        ))}
      </div>
    </article>
  );
}
