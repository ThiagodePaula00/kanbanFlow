import {
  ArrowRight as ArrowRightIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Plus as PlusIcon,
  Users as UsersIcon,
} from "lucide-react";

export function BoardHeading({
  title,
  onAddTask,
  onShare,
}: {
  title: string;
  onAddTask: () => void;
  onShare: () => void;
}) {
  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
          <button
            aria-label="Board options"
            className="text-zinc-500 hover:text-white"
          >
            <MoreHorizontalIcon size={20} />
          </button>
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onShare}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-zinc-300 hover:bg-white/5"
        >
          <UsersIcon size={14} /> Share
        </button>
        <button
          onClick={onAddTask}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-600"
        >
          <PlusIcon size={14} /> Add task{" "}
          <ArrowRightIcon className="hidden sm:block" size={13} />
        </button>
      </div>
    </section>
  );
}
