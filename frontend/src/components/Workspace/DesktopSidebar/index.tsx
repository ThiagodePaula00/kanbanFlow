import Link from "next/link";
import {
  CircleHelp as CircleHelpIcon,
  LayoutGrid as LayoutGridIcon,
  ListTodo as ListTodoIcon,
  Plus as PlusIcon,
  Settings as SettingsIcon,
  Sparkles as SparklesIcon,
  CalendarDays as CalendarDaysIcon,
  MoreHorizontal as MoreHorizontalIcon,
} from "lucide-react";

const primaryLinks = [
  { name: "Overview", href: "/dashboard", icon: LayoutGridIcon },
  { name: "My tasks", href: "/my-tasks", icon: ListTodoIcon },
  { name: "Calendar", href: "/calendar", icon: CalendarDaysIcon },
];
const boards = [
  {
    name: "Product launch",
    href: "/board/product-launch",
    color: "bg-emerald-400",
  },
  {
    name: "Website refresh",
    href: "/board/website-refresh",
    color: "bg-emerald-400",
  },
  { name: "Team hiring", href: "/board/team-hiring", color: "bg-amber-400" },
];

export function DesktopSidebar({ active }: { active: string }) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-white/10 bg-zinc-900/70 p-4 md:flex">
      <Link
        href="/"
        className="mx-auto flex w-full max-w-5xl items-center gap-2.5 font-bold text-white pb-5"
      >
      <span className="text-lg font-bold tracking-tight">
        kanban<span className="text-emerald-300">Flow</span>
      </span>
      </Link>
      <button className="mb-7 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2 text-left">
        <span className="grid size-8 place-items-center rounded-lg bg-emerald-950 font-bold text-emerald-200">
          S
        </span>
        <span className="flex-1">
          <strong className="block text-xs text-white">Studio North</strong>
          <small className="text-[10px] text-zinc-500">Free workspace</small>
        </span>
        <MoreHorizontalIcon size={16} className="text-zinc-500" />
      </button>
      <p className="mb-2 px-2 text-[9px] font-semibold tracking-widest text-zinc-500">
        WORKSPACE
      </p>
      <nav className="grid gap-1">
        {primaryLinks.map(({ name, href, icon: Icon }) => (
          <Link
            key={name}
            href={href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs transition ${active === name ? "bg-emerald-950/70 font-semibold text-emerald-200" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
          >
            <Icon size={16} />
            {name}
            {name === "My tasks" && (
              <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[9px]">
                4
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="mb-2 mt-8 flex items-center justify-between px-2">
        <p className="text-[9px] font-semibold tracking-widest text-zinc-500">
          YOUR BOARDS
        </p>
        <button
          aria-label="Add board"
          className="text-zinc-500 hover:text-white"
        >
          <PlusIcon size={14} />
        </button>
      </div>
      <nav className="grid gap-1">
        {boards.map((board) => (
          <Link
            key={board.name}
            href={board.href}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <i className={`size-2 rounded-sm ${board.color}`} />
            {board.name}
          </Link>
        ))}
      </nav>
      <button className="flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-500 hover:text-white">
        <PlusIcon size={14} /> Create a board
      </button>
      <div className="mt-auto">
        <div className="mb-4 rounded-xl border border-emerald-800/30 bg-emerald-950/20 p-3">
          <span className="flex items-center gap-2 text-[9px] font-semibold tracking-wider text-emerald-200">
            <SparklesIcon size={13} /> MAKE MORE ROOM
          </span>
          <p className="my-2 text-[10px] leading-4 text-zinc-400">
            Upgrade your workspace to unlock more possibilities.
          </p>
          <button className="text-[10px] font-semibold text-emerald-200">
            Explore plans <span className="ml-3">→</span>
          </button>
        </div>
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-zinc-400 hover:bg-white/5"
        >
          <SettingsIcon size={15} /> Settings
        </Link>
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs text-zinc-400 hover:bg-white/5">
          <CircleHelpIcon size={15} /> Help &amp; support
        </button>
        <div className="mt-3 flex items-center gap-2 border-t border-white/10 px-2 pt-3">
          <span className="grid size-8 place-items-center rounded-full bg-amber-950 text-[9px] font-bold text-amber-200">
            AM
          </span>
          <span className="flex-1">
            <strong className="block text-[10px] text-zinc-200">
              Alex Morgan
            </strong>
            <small className="text-[9px] text-zinc-500">
              alex@studionorth.co
            </small>
          </span>
          <MoreHorizontalIcon size={16} className="text-zinc-500" />
        </div>
      </div>
    </aside>
  );
}
