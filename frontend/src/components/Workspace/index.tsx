"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Activity as ActivityIcon, FileText, Sparkles } from "lucide-react";
import { ActivityFeed } from "@/src/components/ActivityFeed";
import { CommandMenu } from "@/src/components/CommandMenu";
import { AIGenerateModal } from "@/src/components/ai/AIGenerateModal";
import { AISummaryModal } from "@/src/components/ai/AISummaryModal";
import { BoardHeading } from "./BoardHeading";
import { BoardPresence } from "./BoardPresence";
import { InviteModal } from "./InviteModal";
import { BoardStats } from "./BoardStats";
import { BoardToolbar } from "./BoardToolbar";
import { KanbanBoard } from "@/src/components/board/KanbanBoard";
import { TaskModal } from "@/src/components/board/TaskModal";
import { WorkspaceShell } from "./WorkspaceShell";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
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
  const router = useRouter();
  const { boards, remove } = useBoards();
  const activeBoardId = boardId ?? boards[0]?.id;

  const {
    board,
    tasks,
    columns,
    members,
    presentUsers,
    activity,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    moveColumn,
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
  const [aiGenKey, setAiGenKey] = useState(0);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandKey, setCommandKey] = useState(0);
  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false);
  const [deletingBoard, setDeletingBoard] = useState(false);

  const openCommandMenu = useCallback(() => {
    setCommandKey((key) => key + 1);
    setCommandOpen(true);
  }, []);
  const openAIGenerator = useCallback((column: string) => {
    setAiGenKey((key) => key + 1);
    setAiGen({ open: true, column });
  }, []);

  const handleDeleteBoard = async () => {
    if (!activeBoardId) return;
    setDeletingBoard(true);
    try {
      await remove(activeBoardId);
      toast.success("Board deleted");
      setConfirmDeleteBoard(false);
      router.push("/dashboard");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Could not delete the board",
      );
    } finally {
      setDeletingBoard(false);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (commandOpen) setCommandOpen(false);
        else openCommandMenu();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [commandOpen, openCommandMenu]);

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
    (section === "Overview" ? (boards[0]?.title ?? "Board") : section);

  return (
    <WorkspaceShell section={section} onSearch={openCommandMenu}>
      <div className="mx-auto max-w-375">
        <BoardHeading
          title={boardTitle}
          onAddTask={() => openNewTask(columns[0]?.name ?? "To do")}
          onShare={() => setInviteOpen(true)}
          onDelete={
            board?.isOwner ? () => setConfirmDeleteBoard(true) : undefined
          }
        />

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
            onClick={() => openAIGenerator(columns[0]?.name ?? "To do")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white transition hover:bg-brand-bright"
          >
            <Sparkles size={14} /> AI tasks
          </button>
        </div>

        {activeBoardId ? <BoardPresence users={presentUsers} /> : null}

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
            allTasks={tasks}
            onTaskClick={openTask}
            onAddTask={openNewTask}
            onAiGenerate={openAIGenerator}
            onMoveTask={(taskId, column, index) =>
              void moveTask(taskId, column, index)
            }
            onMoveColumn={(columnId, index) => void moveColumn(columnId, index)}
            onRenameColumn={renameColumn}
            onDeleteColumn={deleteColumn}
            onAddColumn={() => setAddColumnOpen(true)}
          />
        </div>
      </div>

      <TaskModal
        key={`${taskModal.open ? "open" : "closed"}:${taskModal.task?.id ?? taskModal.column}`}
        open={taskModal.open}
        onClose={() =>
          setTaskModal({ open: false, task: null, column: taskModal.column })
        }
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
        key={aiGenKey}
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
        boardTitle={boardTitle}
      />
      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        boardId={activeBoardId}
        boardTitle={board?.title}
      />
      <ActivityFeed
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        entries={activity}
        boardId={activeBoardId}
      />
      <CommandMenu
        key={commandKey}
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
      <ConfirmDialog
        open={confirmDeleteBoard}
        onClose={() => {
          if (!deletingBoard) setConfirmDeleteBoard(false);
        }}
        onConfirm={() => void handleDeleteBoard()}
        loading={deletingBoard}
        danger
        title="Delete this board?"
        description={`"${boardTitle}" and all of its columns and tasks will be permanently deleted.`}
        confirmLabel="Delete board"
      />
    </WorkspaceShell>
  );
}
