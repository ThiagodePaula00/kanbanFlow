"use client";

import { useEffect, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
import { cn } from "@/src/lib/utils";
import type { BoardColumn, Task } from "@/src/utils/task-types";
import { TaskCard } from "../TaskCard";

const accents = [
  "bg-emerald-400",
  "bg-amber-400",
  "bg-plum",
  "bg-sky-400",
  "bg-emerald-300",
];

type ColumnProps = {
  column: BoardColumn;
  index: number;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (column: string) => void;
  onAiGenerate: (column: string) => void;
  onRename: (previous: string, title: string) => void;
  onDelete: (column: string) => void;
};

export function Column({
  column,
  index,
  tasks,
  onTaskClick,
  onAddTask,
  onAiGenerate,
  onRename,
  onDelete,
}: ColumnProps) {
  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef: setSortableNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `column-${column.id}`,
    data: { type: "column", column },
  });
  const { setNodeRef, isOver } = useDroppable({
    id: column.name,
    data: { type: "columnDrop", column },
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [title, setTitle] = useState(column.name);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const commitRename = () => {
    setEditing(false);
    const next = title.trim();
    if (next && next !== column.name) onRename(column.name, next);
    else setTitle(column.name);
  };

  return (
    <section
      className={cn(
        "flex h-full w-[300px] shrink-0 flex-col rounded-xl border border-white/8 bg-white/[0.025] p-2.5 transition-colors",
        isOver && "border-emerald-600/50 bg-emerald-950/20",
        isDragging && "z-10 opacity-60",
      )}
      ref={setSortableNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
    >
      <header className="mb-2 flex items-center gap-2 px-1.5 pt-1">
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${column.name} column`}
          className="cursor-grab rounded text-zinc-600 hover:text-zinc-300 active:cursor-grabbing"
        >
          <GripVertical className="size-3.5" />
        </button>
        <i
          className={cn("size-2 rounded-full", accents[index % accents.length])}
        />
        {editing ? (
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={commitRename}
            onKeyDown={(event) => event.key === "Enter" && commitRename()}
            className="w-full rounded bg-black/30 px-2 py-0.5 text-xs font-semibold text-white outline-none ring-1 ring-emerald-700/50"
          />
        ) : (
          <h3
            className="cursor-text text-xs font-semibold text-zinc-200"
            onDoubleClick={() => {
              setTitle(column.name);
              setEditing(true);
            }}
          >
            {column.name}
          </h3>
        )}
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tabular text-zinc-400">
          {tasks.length}
        </span>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            onClick={() => onAddTask(column.name)}
            aria-label={`Add task to ${column.name}`}
            className="rounded p-1.5 text-zinc-500 transition hover:bg-white/5 hover:text-white"
          >
            <Plus className="size-4" />
          </button>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={`${column.name} options`}
              className="rounded p-1.5 text-zinc-500 transition hover:bg-white/5 hover:text-white"
            >
              <MoreHorizontal className="size-4" />
            </button>
            {menuOpen && (
              <div className="animate-in absolute right-0 z-20 mt-1 w-44 rounded-xl border border-white/10 bg-asphalt p-1.5 shadow-2xl shadow-black/50">
                <MenuItem
                  icon={Sparkles}
                  onClick={() => {
                    setMenuOpen(false);
                    onAiGenerate(column.name);
                  }}
                >
                  Generate with AI
                </MenuItem>
                <MenuItem
                  icon={Pencil}
                  onClick={() => {
                    setMenuOpen(false);
                    setTitle(column.name);
                    setEditing(true);
                  }}
                >
                  Rename
                </MenuItem>
                <div className="my-1 border-t border-white/10" />
                <MenuItem
                  icon={Trash2}
                  danger
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmOpen(true);
                  }}
                >
                  Delete column
                </MenuItem>
              </div>
            )}
          </div>
        </div>
      </header>

      <div
        ref={setNodeRef}
        className="no-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto px-0.5 pb-1"
      >
        <SortableContext
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>

        <button
          onClick={() => onAddTask(column.name)}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/10 bg-white/[0.02] py-2.5 text-[11px] font-medium text-zinc-500 transition hover:border-emerald-800 hover:bg-emerald-950/20 hover:text-emerald-200"
        >
          <Plus className="size-3.5" /> Add task
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          onDelete(column.name);
          setConfirmOpen(false);
        }}
        title="Delete column?"
        description={`“${column.name}” and all its tasks will be removed from this session.`}
        confirmLabel="Delete column"
        danger
      />
    </section>
  );
}

function MenuItem({
  icon: Icon,
  children,
  onClick,
  danger,
}: {
  icon: typeof Sparkles;
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition",
        danger
          ? "text-rose-300 hover:bg-rose-950/40"
          : "text-zinc-400 hover:bg-white/5 hover:text-white",
      )}
    >
      <Icon className="size-3.5" /> {children}
    </button>
  );
}
