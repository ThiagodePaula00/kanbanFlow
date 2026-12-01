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
        <p className="flex items-center gap-2 text-[10px] font-semibold tracking-widest text-zinc-500">
          <i className="size-1.5 rounded-full bg-emerald-400" />
          PRODUCT TEAM <span>·</span> UPDATED JUST NOW
        </p>
        <h1 className="mt-3 flex items-center gap-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
          <button
            aria-label="Board options"
            className="text-zinc-500 hover:text-white"
          >
            <MoreHorizontalIcon size={20} />
          </button>
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Everything we need to make this launch a good one.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex -space-x-2 pr-2">
          {["AM", "JL", "SK", "+2"].map((name, index) => (
            <span
              key={name}
              className={`grid size-7 place-items-center rounded-full border-2 border-zinc-950 text-[8px] font-bold ${index === 1 ? "bg-orange-900 text-orange-100" : index === 2 ? "bg-emerald-900 text-emerald-100" : "bg-emerald-900 text-emerald-100"}`}
            >
              {name}
            </span>
          ))}
        </div>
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
