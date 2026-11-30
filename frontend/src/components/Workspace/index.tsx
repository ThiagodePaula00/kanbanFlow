"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Activity as ActivityIcon,
  Command as CommandIcon,
  FileText,
  Sparkles,
} from "lucide-react";
import { ActivityFeed } from "@/src/components/ActivityFeed";
import { CommandMenu } from "@/src/components/CommandMenu";
import { AIGenerateModal } from "@/src/components/ai/AIGenerateModal";
import { AISummaryModal } from "@/src/components/ai/AISummaryModal";
import { BoardHeading } from "./BoardHeading";
import { BoardStats } from "./BoardStats";
import { BoardToolbar } from "./BoardToolbar";
import { DesktopSidebar } from "./DesktopSidebar";
import { KanbanBoard } from "@/src/components/board/KanbanBoard";
import { TaskModal } from "@/src/components/board/TaskModal";
import { MobileHeader } from "./MobileHeader";
import { PromptDialog } from "@/src/components/ui/PromptDialog";
import { useBoards } from "@/src/context/BoardsContext";
import { useBoard } from "@/src/hooks/useBoard";
import { aiApi } from "@/src/lib/api";
import type { Task } from "@/src/utils/task-types";

type WorkspaceProps = { section?: string; boardId?: string };

export default function Workspace({
  section = "Overview",
  boardId,
}: WorkspaceProps) {
  const { boards } = useBoards();
  const activeBoardId = boardId ?? boards[0]?.id;

  const {
    board,
    tasks,
    columns,
    members,
    activity,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    addColumn,
    renameColumn,
    deleteColumn,
  } = useBoard(activeBoardId);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All tasks");
  const [taskModal, setTaskModal] = useState<{
    open: boolean;
    task: Task | null;
    column: string;
  }>({ open: false, task: null, column: columns[0]?.name ?? "To do" });
  const [aiGen, setAiGen] = useState<{ open: boolean; column: string }>({
    open: false,
    column: columns[0]?.name ?? "To do",
  });
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [addColumnOpen, setAddColumnOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((current) => !current);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (filter !== "All tasks" && task.priority !== filter) return false;
        if (!query.trim()) return true;
        const term = query.toLowerCase();
        return (
          task.title.toLowerCase().includes(term) ||
          (task.description ?? "").toLowerCase().includes(term)
        );
      }),
    [tasks, query, filter],
  );

  const openTask = (task: Task) =>
    setTaskModal({ open: true, task, column: task.column });

  const openNewTask = (column: string) =>
    setTaskModal({ open: true, task: null, column });

  async function handleBreakdown(task: Task) {
    let subtasks: Array<Pick<Task, "title" | "description" | "priority">> = [
      {
        title: `Define scope for “${task.title}”`,
        description: "Generated from the parent task.",
        priority: "High",
      },
      {
        title: `Draft an approach for “${task.title}”`,
        description: "Generated from the parent task.",
        priority: "Medium",
      },
      {
        title: `Review and ship “${task.title}”`,
        description: "Generated from the parent task.",
        priority: "Medium",
      },
    ];

    try {
      if (!activeBoardId) throw new Error("offline");
      const result = await aiApi.breakdown(activeBoardId, {
        taskId: String(task.id),
      });
      subtasks = result.tasks.map((item) => ({
        title: item.title,
        description: item.description,
        priority: item.priority,
      }));
    } catch {
      /* Keep the local breakdown if the AI endpoint is unavailable. */
    }

    await Promise.all(
      subtasks.map((subtask) =>
        createTask({
          ...subtask,
          column: task.column,
          owner: task.owner === "Unassigned" ? undefined : task.owner,
          initials: task.initials,
          tag: task.tag,
        }),
      ),
    );
    toast.success(`Added ${subtasks.length} subtasks`);
  }

  const boardTitle =
    board?.title ??
    (section === "Overview" ? boards[0]?.title ?? "Product launch" : section);

  return (
    <div className="flex min-h-screen bg-void text-frost">
      <DesktopSidebar active={section} />
      <main className="min-w-0 flex-1">
        <MobileHeader title={section} />
        <div className="hidden h-14 items-center justify-between border-b border-white/10 bg-asphalt/60 px-8 md:flex">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            Workspace <span>/</span>{" "}
            <strong className="font-medium text-zinc-300">{section}</strong>
          </div>
          <div className="grid size-7 place-items-center rounded-full bg-emerald-950 text-[9px] font-bold text-emerald-200">
            AM
          </div>
        </div>
        <div className="mx-auto max-w-375 p-4 sm:p-6 lg:p-8">
          <BoardHeading title={boardTitle} onAddTask={() => openNewTask(columns[0]?.name ?? "To do")} />

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => setActivityOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs text-zinc-300 transition hover:bg-white/5"
            >
              <ActivityIcon size={14} /> Activity
            </button>
            <button
              onClick={() => setSummaryOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs text-zinc-300 transition hover:bg-white/5"
            >
              <FileText size={14} /> Summary
            </button>
            <button
              onClick={() => setAiGen({ open: true, column: columns[0]?.name ?? "To do" })}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white transition hover:bg-brand-bright"
            >
              <Sparkles size={14} /> AI tasks
            </button>
          </div>

          <BoardStats tasks={tasks} />
          <BoardToolbar
            query={query}
            onQueryChange={setQuery}
            filter={filter}
            onFilterChange={setFilter}
          />

          <div className="mt-1 h-[calc(100vh-320px)] min-h-96 overflow-hidden">
            <KanbanBoard
              columns={columns}
              tasks={filteredTasks}
              onTaskClick={openTask}
              onAddTask={openNewTask}
              onAiGenerate={(column) => setAiGen({ open: true, column })}
              onMoveTask={(taskId, column) => void moveTask(taskId, column)}
              onRenameColumn={renameColumn}
              onDeleteColumn={deleteColumn}
              onAddColumn={() => setAddColumnOpen(true)}
            />
          </div>

          <footer className="mt-4 flex items-center justify-between text-[10px] text-zinc-600">
            <button
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-1.5 transition hover:text-zinc-300"
            >
              <CommandIcon size={12} />
              <kbd className="rounded border border-white/10 px-1">K</kbd> Quick
              search
            </button>
            <span className="flex items-center gap-1.5">
              Last synced just now
              <i className="inline-block size-1.5 rounded-full bg-emerald-400" />
            </span>
          </footer>
        </div>
      </main>

      <TaskModal
        open={taskModal.open}
        onClose={() => setTaskModal({ open: false, task: null, column: taskModal.column })}
        task={taskModal.task}
        defaultColumn={taskModal.column}
        columns={columns}
        members={members}
        onCreate={createTask}
        onUpdate={updateTask}
        onDelete={deleteTask}
        onBreakdown={handleBreakdown}
      />
      <AIGenerateModal
        open={aiGen.open}
        onClose={() => setAiGen({ open: false, column: aiGen.column })}
        columns={columns}
        defaultColumn={aiGen.column}
        boardId={activeBoardId}
        onCreate={async (suggestions) => {
          for (const suggestion of suggestions) {
            await createTask(suggestion);
          }
        }}
      />
      <AISummaryModal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        tasks={tasks}
        boardId={activeBoardId}
      />
      <ActivityFeed
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        entries={activity}
      />
      <CommandMenu
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        tasks={tasks}
        onTaskSelect={openTask}
      />
      <PromptDialog
        open={addColumnOpen}
        onClose={() => setAddColumnOpen(false)}
        title="Add column"
        description="Give your new column a name."
        label="Column name"
        placeholder="e.g. Backlog"
        submitLabel="Add column"
        onSubmit={(name) => {
          addColumn(name);
          setAddColumnOpen(false);
        }}
      />
    </div>
  );
}
