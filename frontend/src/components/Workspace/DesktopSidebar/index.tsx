"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays as CalendarDaysIcon,
  ChevronsLeft as ChevronsLeftIcon,
  ChevronsRight as ChevronsRightIcon,
  CircleHelp as CircleHelpIcon,
  LayoutGrid as LayoutGridIcon,
  ListTodo as ListTodoIcon,
  Loader2,
  LogOut as LogOutIcon,
  Plus as PlusIcon,
  Shield as ShieldIcon,
  Trash2 as TrashIcon,
} from "lucide-react";
import { PromptDialog } from "@/src/components/ui/PromptDialog";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
import { useAuth } from "@/src/context/AuthContext";
import { useBoards } from "@/src/context/BoardsContext";
import toast from "react-hot-toast";

const primaryLinks = [
  { name: "Overview", href: "/dashboard", icon: LayoutGridIcon },
  { name: "My tasks", href: "/my-tasks", icon: ListTodoIcon },
  { name: "Calendar", href: "/calendar", icon: CalendarDaysIcon },
];

const boardInitials = (title: string) =>
  title
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "•";

const SIDEBAR_STORAGE_KEY = "kanbanflow:sidebar-collapsed";
const SIDEBAR_EVENT = "kanbanflow:sidebar-change";

const subscribeToSidebar = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(SIDEBAR_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SIDEBAR_EVENT, onChange);
  };
};

const getSidebarCollapsed = () => {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
};

const getServerSidebarCollapsed = () => false;

const storeSidebarCollapsed = (collapsed: boolean) => {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    /* Storage can be unavailable (private mode); keep the session state. */
  }
  window.dispatchEvent(new Event(SIDEBAR_EVENT));
};

export function DesktopSidebar({
  active,
  onSearch,
}: {
  active: string;
  onSearch?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuth();
  const { boards, loading, create, remove } = useBoards();
  const collapsed = useSyncExternalStore(
    subscribeToSidebar,
    getSidebarCollapsed,
    getServerSidebarCollapsed,
  );
  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [boardToDelete, setBoardToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [deletingBoard, setDeletingBoard] = useState(false);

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

  async function deleteBoard() {
    if (!boardToDelete) return;
    setDeletingBoard(true);
    try {
      await remove(boardToDelete.id);
      toast.success(`"${boardToDelete.title}" was deleted`);
      setBoardToDelete(null);
      if (pathname === `/board/${boardToDelete.id}`) {
        router.push("/dashboard");
      }
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Could not delete the board",
      );
    } finally {
      setDeletingBoard(false);
    }
  }

  return (
    <aside
      className={`hidden shrink-0 flex-col border-r border-white/10 bg-zinc-900/70 transition-[width] duration-200 ease-out md:flex ${
        collapsed ? "w-16 items-center px-2 py-4" : "w-60 p-4"
      }`}
    >
      <div
        className={`flex w-full flex-col gap-3 ${
          collapsed ? "items-center" : "items-start pb-5"
        }`}
      >
        <Link
          href="/"
          title="kanbanFlow"
          className="flex items-center gap-2.5 font-bold text-white"
        >
          {collapsed ? (
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-sm font-bold text-white">
              k
            </span>
          ) : (
            <span className="text-lg font-bold tracking-tight">
              kanban<span className="text-emerald-300">Flow</span>
            </span>
          )}
        </Link>
        <button
          onClick={() => storeSidebarCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid size-7 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
        >
          {collapsed ? (
            <ChevronsRightIcon size={16} />
          ) : (
            <ChevronsLeftIcon size={16} />
          )}
        </button>
      </div>

      {collapsed ? (
        <span className="mb-2 h-px w-8 bg-white/10" />
      ) : (
        <p className="mb-2 px-2 text-[9px] font-semibold tracking-widest text-zinc-500">
          WORKSPACE
        </p>
      )}
      <nav
        className={collapsed ? "grid justify-items-center gap-1" : "grid gap-1"}
      >
        {primaryLinks.map(({ name, href, icon: Icon }) => {
          const isActive = active === name;
          return (
            <Link
              key={name}
              href={href}
              title={collapsed ? name : undefined}
              aria-label={name}
              className={`flex items-center rounded-lg text-xs transition ${
                collapsed ? "size-9 justify-center" : "gap-3 px-3 py-2.5"
              } ${
                isActive
                  ? "bg-emerald-950/70 font-semibold text-emerald-200"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={16} />
              {!collapsed && name}
            </Link>
          );
        })}
      </nav>

      {collapsed ? (
        <span className="my-3 h-px w-8 bg-white/10" />
      ) : (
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
      )}
      <nav
        className={
          collapsed ? "grid w-full justify-items-center gap-1" : "grid gap-1"
        }
      >
        {loading && !collapsed && (
          <span className="flex items-center gap-2 px-3 py-2 text-[11px] text-zinc-500">
            <Loader2 size={12} className="animate-spin" /> Loading boards…
          </span>
        )}
        {!loading && boards.length === 0 && !collapsed && (
          <span className="px-3 py-2 text-[11px] text-zinc-500">
            No boards yet.
          </span>
        )}
        {boards.map((board) => {
          const isActive = pathname === `/board/${board.id}`;
          if (collapsed) {
            return (
              <Link
                key={board.id}
                href={`/board/${board.id}`}
                title={board.title}
                aria-label={board.title}
                className={`grid size-8 place-items-center rounded-lg text-[9px] font-bold transition ${
                  board.color === "amber"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-emerald-500/15 text-emerald-300"
                } ${isActive ? "ring-1 ring-emerald-300/60" : "hover:bg-white/10"}`}
              >
                {boardInitials(board.title)}
              </Link>
            );
          }
          return (
            <div
              key={board.id}
              className={`group flex items-center rounded-lg transition ${
                isActive
                  ? "bg-white/5 font-semibold text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Link
                href={`/board/${board.id}`}
                title={board.title}
                className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-xs"
              >
                <i
                  className={`size-2 shrink-0 rounded-sm ${
                    board.color === "amber" ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate">{board.title}</span>
                {typeof board.taskCount === "number" && (
                  <span className="text-[9px] text-zinc-600">
                    {board.taskCount}
                  </span>
                )}
              </Link>
              {board.isOwner && (
                <button
                  type="button"
                  aria-label={`Delete ${board.title}`}
                  title={`Delete ${board.title}`}
                  onClick={() =>
                    setBoardToDelete({ id: board.id, title: board.title })
                  }
                  className="mr-1 grid size-7 shrink-0 place-items-center rounded text-zinc-500 transition hover:bg-rose-950/50 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <TrashIcon size={14} />
                </button>
              )}
            </div>
          );
        })}
      </nav>
      {collapsed ? (
        <button
          onClick={() => setCreating(true)}
          aria-label="Create a board"
          title="Create a board"
          className="mt-1 grid size-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
        >
          <PlusIcon size={15} />
        </button>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-500 hover:text-white"
        >
          <PlusIcon size={14} /> Create a board
        </button>
      )}

      <div
        className={`mt-auto ${collapsed ? "grid justify-items-center gap-1" : ""}`}
      >
        <button
          onClick={onSearch}
          title="Search tasks and pages"
          aria-label="Help and search"
          className={`flex items-center rounded-lg text-xs text-zinc-400 hover:bg-white/5 hover:text-white ${
            collapsed ? "size-9 justify-center" : "w-full gap-3 px-3 py-2"
          }`}
        >
          <CircleHelpIcon size={15} />
          {!collapsed && "Help & search"}
        </button>
        <button
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          title="Log out"
          aria-label="Log out"
          className={`flex items-center rounded-lg text-xs text-zinc-400 hover:bg-rose-950/40 hover:text-rose-300 ${
            collapsed ? "size-9 justify-center" : "w-full gap-3 px-3 py-2"
          }`}
        >
          <LogOutIcon size={15} />
          {!collapsed && "Log out"}
        </button>
        <Link
          href="/privacy"
          title="Privacy policy"
          aria-label="Privacy policy"
          className={`flex items-center rounded-lg text-xs text-zinc-400 hover:bg-white/5 hover:text-white ${
            collapsed ? "size-9 justify-center" : "w-full gap-3 px-3 py-2"
          }`}
        >
          <ShieldIcon size={15} />
          {!collapsed && "Privacy policy"}
        </Link>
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
      <ConfirmDialog
        open={boardToDelete !== null}
        onClose={() => {
          if (!deletingBoard) setBoardToDelete(null);
        }}
        onConfirm={() => void deleteBoard()}
        loading={deletingBoard}
        danger
        title="Delete this board?"
        description={`"${boardToDelete?.title ?? ""}" and all of its columns and tasks will be permanently deleted.`}
        confirmLabel="Delete board"
      />
    </aside>
  );
}
