"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CircleHelp as CircleHelpIcon,
  LayoutGrid as LayoutGridIcon,
  ListTodo as ListTodoIcon,
  Loader2,
  Plus as PlusIcon,
  Settings as SettingsIcon,
  Sparkles as SparklesIcon,
  CalendarDays as CalendarDaysIcon,
  MoreHorizontal as MoreHorizontalIcon,
} from "lucide-react";
import { PromptDialog } from "@/src/components/ui/PromptDialog";
import { useAuth } from "@/src/context/AuthContext";
import { useBoards } from "@/src/context/BoardsContext";
import { initials } from "@/src/lib/utils";

const primaryLinks = [
  { name: "Overview", href: "/dashboard", icon: LayoutGridIcon },
  { name: "My tasks", href: "/my-tasks", icon: ListTodoIcon },
  { name: "Calendar", href: "/calendar", icon: CalendarDaysIcon },
];

export function DesktopSidebar({ active }: { active: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { boards, loading, create } = useBoards();
  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function createBoard(title: string) {
    setSubmitting(true);
    try {
      const board = await create({ title });
      setCreating(false);
      router.push(`/board/${board.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-white/10 bg-zinc-900/70 p-4 md:flex">
      <Link
        href="/"
        className="mx-auto flex w-full max-w-5xl items-center gap-2.5 pb-5 font-bold text-white"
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
          </Link>
        ))}
      </nav>
      <div className="mb-2 mt-8 flex items-center justify-between px-2">
        <p className="text-[9px] font-semibold tracking-widest text-zinc-500">
          YOUR BOARDS
        </p>
        <button
          aria-label="Add board"
          onClick={() => setCreating(true)}
          className="text-zinc-500 hover:text-white"
        >
          <PlusIcon size={14} />
        </button>
      </div>
      <nav className="grid gap-1">
        {loading && (
          <span className="flex items-center gap-2 px-3 py-2 text-[11px] text-zinc-500">
            <Loader2 size={12} className="animate-spin" /> Loading boards…
          </span>
        )}
        {!loading && boards.length === 0 && (
          <span className="px-3 py-2 text-[11px] text-zinc-500">
            No boards yet.
          </span>
        )}
        {boards.map((board) => (
          <Link
            key={board.id}
            href={`/board/${board.id}`}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs transition ${
              pathname === `/board/${board.id}`
                ? "bg-white/5 font-semibold text-white"
                : "text-zinc-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <i
              className={`size-2 rounded-sm ${
                board.color === "amber" ? "bg-amber-400" : "bg-emerald-400"
              }`}
            />
            <span className="min-w-0 flex-1 truncate">{board.title}</span>
            {typeof board.taskCount === "number" && (
              <span className="text-[9px] text-zinc-600">{board.taskCount}</span>
            )}
          </Link>
        ))}
      </nav>
      <button
        onClick={() => setCreating(true)}
        className="flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-500 hover:text-white"
      >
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
            {initials(user?.name ?? "Alex Morgan")}
          </span>
          <span className="flex-1">
            <strong className="block text-[10px] text-zinc-200">
              {user?.name ?? "Alex Morgan"}
            </strong>
            <small className="block max-w-32 truncate text-[9px] text-zinc-500">
              {user?.email ?? "sign in to sync"}
            </small>
          </span>
          <MoreHorizontalIcon size={16} className="text-zinc-500" />
        </div>
      </div>

      <PromptDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Create a board"
        description="Give your new board a name. Four default columns will be created."
        label="Board name"
        placeholder="e.g. Product launch"
        submitLabel={submitting ? "Creating…" : "Create board"}
        onSubmit={(title) => void createBoard(title)}
      />
    </aside>
  );
}
