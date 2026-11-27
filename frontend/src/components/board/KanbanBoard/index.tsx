"use client";

import { useMemo, useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Plus } from "lucide-react";
import type { BoardColumn, Task } from "@/src/utils/task-types";
import { Column } from "../Column";
import { TaskCard } from "../TaskCard";

type KanbanBoardProps = {
  columns: BoardColumn[];
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (column: string) => void;
  onAiGenerate: (column: string) => void;
  onMoveTask: (taskId: Task["id"], column: string) => void;
  onRenameColumn: (previous: string, title: string) => void;
  onDeleteColumn: (column: string) => void;
  onAddColumn: () => void;
};

export function KanbanBoard({
  columns,
  tasks,
  onTaskClick,
  onAddTask,
  onAiGenerate,
  onMoveTask,
  onRenameColumn,
  onDeleteColumn,
  onAddColumn,
}: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const tasksByColumn = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const column of columns) map[column.name] = [];
    for (const task of tasks) (map[task.column] ||= []).push(task);
    for (const name in map) {
      map[name].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    }
    return map;
  }, [columns, tasks]);

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveTask(tasks.find((task) => task.id === active.id) ?? null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    if (!over) return;
    const moving = tasks.find((task) => task.id === active.id);
    if (!moving) return;

    const overData = over.data.current as
      | { type?: string; task?: Task }
      | undefined;
    const targetColumn =
      overData?.type === "column"
        ? String(over.id)
        : overData?.task?.column ?? moving.column;

    onMoveTask(moving.id, targetColumn);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="flex h-full gap-4 overflow-x-auto pb-4">
        {columns.map((column, index) => (
          <Column
            key={column.name}
            column={column}
            index={index}
            tasks={tasksByColumn[column.name] || []}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onAiGenerate={onAiGenerate}
            onRename={onRenameColumn}
            onDelete={onDeleteColumn}
          />
        ))}

        <button
          onClick={onAddColumn}
          className="flex h-11 w-[240px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/10 text-xs font-medium text-zinc-500 transition hover:border-emerald-700/50 hover:bg-white/[0.03] hover:text-emerald-200"
        >
          <Plus className="size-4" /> Add column
        </button>
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-[284px]">
            <TaskCard task={activeTask} overlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
