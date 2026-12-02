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
import {
  SortableContext,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { BoardColumn, Task } from "@/src/utils/task-types";
import { Column } from "../Column";
import { TaskCard } from "../TaskCard";

type KanbanBoardProps = {
  columns: BoardColumn[];
  tasks: Task[];
  allTasks?: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (column: string) => void;
  onAiGenerate: (column: string) => void;
  onMoveTask: (taskId: Task["id"], column: string, index: number) => void;
  onMoveColumn: (columnId: string, index: number) => void;
  onRenameColumn: (previous: string, title: string) => void;
  onDeleteColumn: (column: string) => void;
  onAddColumn: () => void;
};

export function KanbanBoard({
  columns,
  tasks,
  allTasks = tasks,
  onTaskClick,
  onAddTask,
  onAiGenerate,
  onMoveTask,
  onMoveColumn,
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

  const orderedTasksByColumn = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const column of columns) map[column.name] = [];
    for (const task of allTasks) (map[task.column] ||= []).push(task);
    for (const name in map) {
      map[name].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    }
    return map;
  }, [allTasks, columns]);

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveTask(tasks.find((task) => task.id === active.id) ?? null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    if (!over) return;

    const activeData = active.data.current as
      { type?: string; column?: BoardColumn } | undefined;
    const moving = tasks.find((task) => task.id === active.id);

    const overData = over.data.current as
      { type?: string; task?: Task; column?: BoardColumn } | undefined;

    if (activeData?.type === "column" && activeData.column) {
      if (over.id === active.id) return;
      const targetColumn =
        overData?.column ??
        columns.find(
          (column) =>
            column.name === overData?.task?.column ||
            column.id === overData?.task?.columnId,
        );
      if (!targetColumn) return;
      const fromIndex = columns.findIndex(
        (column) => column.id === activeData.column?.id,
      );
      const toIndex = columns.findIndex(
        (column) => column.id === targetColumn.id,
      );
      if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
        onMoveColumn(activeData.column.id, toIndex);
      }
      return;
    }

    if (!moving || over.id === active.id) return;
    const targetColumn =
      overData?.column?.name ?? overData?.task?.column ?? moving.column;
    const targetTasks = orderedTasksByColumn[targetColumn] ?? [];
    const targetIndex = overData?.task
      ? targetTasks.findIndex((task) => task.id === overData.task?.id)
      : targetTasks.length;
    onMoveTask(moving.id, targetColumn, targetIndex);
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
        <SortableContext
          items={columns.map((column) => `column-${column.id}`)}
          strategy={horizontalListSortingStrategy}
        >
          {columns.map((column, index) => (
            <Column
              key={column.id}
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
        </SortableContext>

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
