"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BarChart3,
  CheckSquare,
  Clock,
  Crown,
  FolderKanban,
  LayoutGrid,
  PieChart,
  Plus,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";
import { CommandMenu } from "@/src/components/CommandMenu";
import { PromptDialog } from "@/src/components/ui/PromptDialog";
import { WorkspaceShell } from "@/src/components/Workspace/WorkspaceShell";
import { useAuth } from "@/src/context/AuthContext";
import { useBoards } from "@/src/context/BoardsContext";
import { useWorkspace } from "@/src/hooks/useWorkspace";
import type { Board } from "@/src/lib/api";
import { cn, colorFromId, relativeTime } from "@/src/lib/utils";

const ease = [0.16, 1, 0.3, 1] as const;

const taskCountOf = (board: Board) => Number(board.taskCount ?? 0);

const boardColor = (board: Board) =>
  board.color?.startsWith("#") ? board.color : colorFromId(board.id);

const updatedTime = (board: Board) => {
  const value = board.updatedAt ? new Date(board.updatedAt).getTime() : 0;
  return Number.isNaN(value) ? 0 : value;
};

export function DashboardView() {
  const router = useRouter();
  const { user } = useAuth();
  const { boards, loading, create } = useBoards();
  const { tasks } = useWorkspace();
  const [commandOpen, setCommandOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const stats = useMemo(() => {
    const totalTasks = boards.reduce(
      (sum, board) => sum + taskCountOf(board),
      0,
    );
    const owned = boards.filter((board) => board.isOwner).length;
    return {
      total: boards.length,
      totalTasks,
      owned,
      shared: boards.length - owned,
    };
  }, [boards]);

  const trends = useMemo(() => {
    const sizes = boards.map(taskCountOf);
    return {
      boards: sizes,
      tasks: [...sizes].sort((a, b) => b - a),
      owned: boards.filter((board) => board.isOwner).map(taskCountOf),
      shared: boards.filter((board) => !board.isOwner).map(taskCountOf),
    };
  }, [boards]);

  const topBoards = useMemo(
    () =>
      [...boards].sort((a, b) => taskCountOf(b) - taskCountOf(a)).slice(0, 7),
    [boards],
  );

  const recentBoards = useMemo(
    () =>
      [...boards].sort((a, b) => updatedTime(b) - updatedTime(a)).slice(0, 4),
    [boards],
  );

  const avgPerBoard = stats.total
    ? Math.round(stats.totalTasks / stats.total)
    : 0;
  const ownedPct = stats.total
    ? Math.round((stats.owned / stats.total) * 100)
    : 0;

  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "there";

  async function createBoard(title: string) {
    setCreating(true);
    try {
      const board = await create({ title });
      setCreateOpen(false);
      router.push(`/board/${board.id}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <WorkspaceShell section="Overview" onSearch={() => setCommandOpen(true)}>
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-semibold tracking-widest text-zinc-500">
            <i className="size-1.5 rounded-full bg-emerald-400" />
            WORKSPACE OVERVIEW
          </p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {firstName} 👋
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Your boards and shared projects.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-9 items-center gap-2 self-start rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition hover:bg-emerald-600 sm:self-auto"
        >
          <Plus size={14} /> New board
        </button>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          featured
          label="Total boards"
          value={stats.total}
          hint="Across your workspace"
          icon={FolderKanban}
          trend={trends.boards}
        />
        <KpiCard
          label="Total tasks"
          value={stats.totalTasks}
          hint={`${avgPerBoard} avg per board`}
          icon={CheckSquare}
          trend={trends.tasks}
        />
        <KpiCard
          label="Owned by you"
          value={stats.owned}
          hint={`${ownedPct}% of workspace`}
          icon={Crown}
          trend={trends.owned}
        />
        <KpiCard
          label="Shared with you"
          value={stats.shared}
          hint="From your teammates"
          icon={Share2}
          trend={trends.shared}
        />
      </div>

      {loading ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="skeleton h-80 rounded-xl lg:col-span-8" />
          <div className="skeleton h-80 rounded-xl lg:col-span-4" />
        </div>
      ) : boards.length === 0 ? (
        <EmptyState onCreate={() => setCreateOpen(true)} />
      ) : (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <BoardAnalytics boards={topBoards} className="lg:col-span-8" />
            <Composition
              boards={boards}
              owned={stats.owned}
              shared={stats.shared}
              className="lg:col-span-4"
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <RecentBoards boards={recentBoards} className="lg:col-span-8" />
            <AiPromo
              onCreate={() => setCreateOpen(true)}
              className="lg:col-span-4"
            />
          </div>

          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[9px] font-semibold tracking-widest text-zinc-500">
                ALL BOARDS
              </h3>
              <span className="text-[10px] tabular text-zinc-600">
                {boards.length} boards
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {boards.map((board, index) => (
                <BoardCard key={board.id} board={board} index={index} />
              ))}
            </div>
          </section>
        </>
      )}

      <PromptDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a board"
        description="Give your new board a name. Four default columns will be created."
        label="Board name"
        placeholder="e.g. Product launch"
        submitLabel={creating ? "Creating…" : "Create board"}
        onSubmit={(title) => void createBoard(title)}
      />
      <CommandMenu
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        tasks={tasks}
        onTaskSelect={(task) => {
          if (task.boardId) router.push(`/board/${task.boardId}`);
        }}
      />
    </WorkspaceShell>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  featured = false,
  trend,
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof Sparkles;
  featured?: boolean;
  trend?: number[];
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl p-5",
        featured
          ? "bg-brand text-white shadow-lg shadow-black/20"
          : "border border-white/10 bg-zinc-900/70 text-white",
      )}
    >
      {featured && (
        <div className="absolute -right-8 -top-10 size-28 rounded-full bg-white/10 blur-2xl" />
      )}
      <div className="relative">
        <div className="mb-7 flex items-start justify-between gap-2">
          <span
            className={cn(
              "text-xs font-medium",
              featured ? "text-white/90" : "text-zinc-300",
            )}
          >
            {label}
          </span>
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-lg",
              featured
                ? "bg-white/15 text-white"
                : "bg-emerald-950/70 text-emerald-300",
            )}
          >
            <Icon size={17} />
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-3xl font-semibold leading-none tabular text-white">
              {value}
            </p>
            <p
              className={cn(
                "mt-3 text-[11px]",
                featured ? "text-white/70" : "text-zinc-500",
              )}
            >
              {hint}
            </p>
          </div>
          {trend && trend.length >= 2 && (
            <Sparkbars data={trend} featured={featured} />
          )}
        </div>
      </div>
    </div>
  );
}

function Sparkbars({
  data,
  featured = false,
}: {
  data: number[];
  featured?: boolean;
}) {
  const bars = data.slice(-11);
  const max = Math.max(1, ...bars);
  const peak = Math.max(...bars);

  return (
    <div className="flex h-9 items-end gap-[3px]" aria-hidden="true">
      {bars.map((value, index) => (
        <span
          key={index}
          className={cn(
            "w-1.5 rounded-full",
            featured
              ? "bg-white/40"
              : value === peak
                ? "bg-emerald-400"
                : "bg-emerald-800",
          )}
          style={{ height: `${Math.max((value / max) * 100, 12)}%` }}
        />
      ))}
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  children,
  hint,
}: {
  icon: typeof Sparkles;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-950/70 text-emerald-300">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold tracking-tight text-white">
          {children}
        </h3>
        {hint && <p className="truncate text-[10px] text-zinc-500">{hint}</p>}
      </div>
    </div>
  );
}

function EmptyHint({
  icon: Icon,
  children,
}: {
  icon: typeof Sparkles;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
      <Icon size={22} className="text-zinc-600" />
      <p className="max-w-60 text-[11px] text-zinc-500">{children}</p>
    </div>
  );
}

function BoardAnalytics({
  boards,
  className,
}: {
  boards: Board[];
  className?: string;
}) {
  const total = boards.reduce((sum, board) => sum + taskCountOf(board), 0);
  const max = Math.max(1, ...boards.map(taskCountOf));

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-white/10 bg-zinc-900/70 p-5",
        className,
      )}
    >
      <SectionTitle icon={BarChart3} hint="Tasks across your busiest boards">
        Board analytics
      </SectionTitle>

      {total === 0 ? (
        <EmptyHint icon={BarChart3}>
          No tasks yet — add some to see the breakdown.
        </EmptyHint>
      ) : (
        <div className="mt-2 flex flex-1 flex-col gap-6 lg:flex-row">
          <div className="flex h-56 flex-1 items-end gap-3">
            {boards.map((board, index) => {
              const count = taskCountOf(board);
              const ratio = count / max;
              const color = boardColor(board);

              return (
                <Link
                  key={board.id}
                  href={`/board/${board.id}`}
                  title={`${board.title} · ${count} tasks`}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-3"
                >
                  <div className="relative flex h-full w-full max-w-11 items-end justify-center">
                    {count > 0 ? (
                      <>
                        <span className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold tabular text-white opacity-0 transition group-hover:opacity-100">
                          {count}
                        </span>
                        <motion.div
                          className="w-full rounded-full"
                          style={{
                            backgroundColor: "#09925e",
                            opacity: 0.5 + ratio * 0.5,
                          }}
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max(ratio * 100, 6)}%` }}
                          transition={{
                            duration: 0.6,
                            delay: index * 0.05,
                            ease,
                          }}
                        />
                      </>
                    ) : (
                      <div className="h-full w-full rounded-full border border-white/10" />
                    )}
                  </div>
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold"
                    style={{ backgroundColor: `${color}22`, color }}
                  >
                    {board.title[0]?.toUpperCase() ?? "B"}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="shrink-0 lg:w-72 lg:border-l lg:border-white/10 lg:pl-6">
            <p className="mb-3 text-[9px] font-semibold tracking-widest text-zinc-500">
              BREAKDOWN
            </p>
            <div className="space-y-3">
              {boards.map((board) => {
                const count = taskCountOf(board);
                const share = total ? Math.round((count / total) * 100) : 0;

                return (
                  <Link
                    key={board.id}
                    href={`/board/${board.id}`}
                    className="group flex items-center gap-2.5"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: boardColor(board) }}
                    />
                    <span className="flex-1 truncate text-xs font-medium text-zinc-300 transition group-hover:text-emerald-200">
                      {board.title}
                    </span>
                    <span className="text-xs font-semibold tabular text-white">
                      {count}
                    </span>
                    <span className="w-8 text-right text-[10px] tabular text-zinc-500">
                      {share}%
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Composition({
  boards,
  owned,
  shared,
  className,
}: {
  boards: Board[];
  owned: number;
  shared: number;
  className?: string;
}) {
  const total = boards.length;
  const totalTasks = boards.reduce((sum, board) => sum + taskCountOf(board), 0);
  const avg = total ? Math.round(totalTasks / total) : 0;
  const active = boards.filter((board) => taskCountOf(board) > 0).length;
  const busiest = boards.reduce<Board | null>(
    (best, board) =>
      !best || taskCountOf(board) > taskCountOf(best) ? board : best,
    null,
  );

  const radius = 56;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;
  const ownedLength = total ? (owned / total) * circumference : 0;
  const sharedLength = total ? (shared / total) * circumference : 0;

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-white/10 bg-zinc-900/70 p-5",
        className,
      )}
    >
      <SectionTitle icon={PieChart} hint="Owned vs shared">
        Composition
      </SectionTitle>

      <div className="flex items-center gap-5">
        <div className="relative size-32 shrink-0">
          <svg viewBox="0 0 140 140" className="size-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#27272a"
              strokeWidth={strokeWidth}
            />
            {owned > 0 && (
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#076c45"
                strokeWidth={strokeWidth}
                strokeDasharray={`${ownedLength} ${circumference}`}
              />
            )}
            {shared > 0 && (
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#57a47b"
                strokeWidth={strokeWidth}
                strokeDasharray={`${sharedLength} ${circumference}`}
                strokeDashoffset={-ownedLength}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold leading-none tabular text-white">
              {total}
            </span>
            <span className="mt-1 text-[9px] uppercase tracking-widest text-zinc-500">
              boards
            </span>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <Legend color="#076c45" label="Owned" value={owned} />
          <Legend color="#57a47b" label="Shared" value={shared} />
        </div>
      </div>

      <div className="mt-6 grid flex-1 content-center gap-3 border-t border-white/10 pt-5">
        <StatRow label="Total tasks" value={totalTasks} />
        <StatRow label="Avg per board" value={avg} />
        <StatRow label="Active boards" value={`${active} / ${total}`} />
        {busiest && taskCountOf(busiest) > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">Busiest board</span>
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-xs font-semibold text-white">
                {busiest.title}
              </span>
              <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium tabular text-zinc-400">
                {busiest.taskCount}
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Legend({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-xs text-zinc-400">{label}</span>
      <span className="ml-auto text-xs font-semibold tabular text-white">
        {value}
      </span>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-zinc-400">{label}</span>
      <span className="text-xs font-semibold tabular text-white">{value}</span>
    </div>
  );
}

function RecentBoards({
  boards,
  className,
}: {
  boards: Board[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-white/10 bg-zinc-900/70 p-5",
        className,
      )}
    >
      <SectionTitle icon={Clock} hint="Pick up where you left off">
        Jump back in
      </SectionTitle>

      <div className="flex flex-1 flex-col">
        {boards.map((board) => {
          const color = boardColor(board);
          return (
            <Link
              key={board.id}
              href={`/board/${board.id}`}
              className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/5"
            >
              <span
                className="grid size-8 shrink-0 place-items-center rounded-lg text-[11px] font-bold"
                style={{ backgroundColor: `${color}22`, color }}
              >
                {board.title[0]?.toUpperCase() ?? "B"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-zinc-200 transition group-hover:text-emerald-200">
                  {board.title}
                </p>
                <p className="text-[10px] text-zinc-500">
                  Updated {relativeTime(board.updatedAt) || "just now"}
                </p>
              </div>
              <span className="hidden items-center gap-1 text-[10px] tabular text-zinc-500 sm:flex">
                <Users size={11} /> {board.memberCount ?? 0}
              </span>
              <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium tabular text-zinc-400">
                {taskCountOf(board)} tasks
              </span>
              <ArrowUpRight
                size={14}
                className="shrink-0 text-zinc-600 opacity-0 transition group-hover:text-emerald-300 group-hover:opacity-100"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function AiPromo({
  onCreate,
  className,
}: {
  onCreate: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-xl bg-brand p-5 text-white shadow-lg shadow-black/20",
        className,
      )}
    >
      <div className="absolute -right-10 -top-12 size-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-14 -left-8 size-28 rounded-full bg-white/10 blur-2xl" />
      <div className="relative">
        <span className="grid size-10 place-items-center rounded-lg bg-white/15">
          <Sparkles size={18} />
        </span>
        <h3 className="mt-4 text-base font-semibold tracking-tight">
          Plan with AI
        </h3>
        <p className="mt-1.5 text-xs leading-5 text-white/75">
          Turn a goal into a prioritized backlog in seconds.
        </p>
      </div>
      <button
        onClick={onCreate}
        className="relative mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-white px-4 text-xs font-semibold text-brand transition hover:bg-matcha"
      >
        <Plus size={14} /> New board
      </button>
    </div>
  );
}

function BoardCard({ board, index }: { board: Board; index: number }) {
  const color = boardColor(board);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index % 6) * 0.04, duration: 0.3, ease }}
    >
      <Link
        href={`/board/${board.id}`}
        className="group relative block h-full overflow-hidden rounded-xl border border-white/10 bg-zinc-900/70 p-5 transition hover:border-emerald-700/40"
      >
        <span
          className="absolute inset-x-0 top-0 h-0.5"
          style={{ backgroundColor: color }}
        />
        <div className="mb-3 flex items-start justify-between">
          <span
            className="grid size-10 place-items-center rounded-lg"
            style={{ backgroundColor: `${color}1f`, color }}
          >
            <LayoutGrid size={18} />
          </span>
          <span className="flex items-center gap-1.5 text-zinc-600 transition group-hover:text-emerald-300">
            {!board.isOwner && (
              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-zinc-400">
                Shared
              </span>
            )}
            <ArrowUpRight size={15} />
          </span>
        </div>
        <h4 className="truncate text-sm font-semibold tracking-tight text-white transition group-hover:text-emerald-200">
          {board.title}
        </h4>
        <p className="mt-1.5 line-clamp-2 min-h-8 text-[11px] leading-4 text-zinc-500">
          {board.description || "No description"}
        </p>
        <div className="mt-4 flex items-center gap-4 border-t border-white/8 pt-3 text-[10px] text-zinc-500">
          <span className="flex items-center gap-1.5 tabular">
            <CheckSquare size={12} /> {taskCountOf(board)} tasks
          </span>
          <span className="flex items-center gap-1.5 tabular">
            <Users size={12} /> {board.memberCount ?? 0}
          </span>
          <span className="ml-auto">{relativeTime(board.updatedAt)}</span>
        </div>
      </Link>
    </motion.div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-white/10 bg-zinc-900/40 py-20 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-emerald-950 text-emerald-300">
        <Sparkles size={26} />
      </div>
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-white">
          Create your first board
        </h3>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-400">
          Spin up a board and let AI generate your first set of tasks from a
          simple goal.
        </p>
      </div>
      <button
        onClick={onCreate}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition hover:bg-emerald-600"
      >
        <Plus size={14} /> New board
      </button>
    </div>
  );
}
