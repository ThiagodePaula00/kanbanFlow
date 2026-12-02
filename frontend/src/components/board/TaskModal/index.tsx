"use client";

import { useState, type FormEvent } from "react";
import { GitBranch, Loader2, Trash2 } from "lucide-react";
import { Modal } from "@/src/components/ui/Modal";
import { Button } from "@/src/components/ui/Button";
import { Input, Textarea } from "@/src/components/ui/Input";
import { Select } from "@/src/components/ui/Select";
import { PRIORITIES } from "@/src/lib/utils";
import type { BoardColumn, BoardMember, Task } from "@/src/utils/task-types";

type TaskModalProps = {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  defaultColumn: string;
  columns: BoardColumn[];
  members: BoardMember[];
  onCreate: (data: Partial<Task>) => Promise<unknown>;
  onUpdate: (id: Task["id"], data: Partial<Task>) => Promise<unknown>;
  onDelete: (id: Task["id"]) => Promise<unknown>;
  onBreakdown: (task: Task) => Promise<unknown>;
};

type TaskForm = {
  title: string;
  description: string;
  priority: string;
  due: string;
  owner: string;
  column: string;
};

export function TaskModal({
  open,
  onClose,
  task,
  defaultColumn,
  columns,
  members,
  onCreate,
  onUpdate,
  onDelete,
  onBreakdown,
}: TaskModalProps) {
  const isEdit = Boolean(task);
  const [form, setForm] = useState<TaskForm>(() => ({
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? "Medium",
    due: task?.due ?? "",
    owner: task
      ? task.assigneeId === null
        ? ""
        : task.owner
      : (members[0]?.name ?? ""),
    column: task?.column ?? (defaultColumn || columns[0]?.name || "To do"),
  }));
  const [saving, setSaving] = useState(false);
  const [breakingDown, setBreakingDown] = useState(false);

  const set =
    (key: keyof typeof form) =>
    (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    const member = members.find((item) => item.name === form.owner);
    const payload: Partial<Task> = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority as Task["priority"],
      due: form.due,
      owner: form.owner || "Unassigned",
      initials: member?.initials ?? "—",
      column: form.column,
      assigneeId: member?.id ?? null,
    };
    try {
      if (isEdit && task) await onUpdate(task.id, payload);
      else await onCreate(payload);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit task" : "New task"}
      description={
        isEdit
          ? "Update the details for this task."
          : "Add a task to your board."
      }
      size="md"
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Title"
          placeholder="What needs to be done?"
          autoFocus
          value={form.title}
          onChange={set("title")}
        />
        <Textarea
          label="Description"
          rows={3}
          placeholder="Add more detail…"
          value={form.description}
          onChange={set("description")}
        />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Priority"
            value={form.priority}
            onChange={(value) =>
              setForm((current) => ({ ...current, priority: value }))
            }
          >
            {PRIORITIES.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </Select>
          <Input
            label="Due date"
            type="date"
            value={form.due}
            onChange={set("due")}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Owner"
            value={form.owner}
            onChange={(value) =>
              setForm((current) => ({ ...current, owner: value }))
            }
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.id} value={member.name}>
                {member.name}
              </option>
            ))}
          </Select>
          <Select
            label="Column"
            value={form.column}
            onChange={(value) =>
              setForm((current) => ({ ...current, column: value }))
            }
          >
            {columns.map((column) => (
              <option key={column.name} value={column.name}>
                {column.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          <div>
            {isEdit && task && (
              <Button
                type="button"
                variant="ghost"
                className="text-rose-300 hover:bg-rose-950/40 hover:text-rose-200"
                onClick={async () => {
                  await onDelete(task.id);
                  onClose();
                }}
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {isEdit && task && (
              <Button
                type="button"
                variant="outline"
                disabled={breakingDown}
                onClick={async () => {
                  setBreakingDown(true);
                  try {
                    await onBreakdown(task);
                  } finally {
                    setBreakingDown(false);
                  }
                }}
              >
                {breakingDown ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <GitBranch className="size-4" />
                )}
                AI breakdown
              </Button>
            )}
            <Button type="submit" loading={saving}>
              {isEdit ? "Save" : "Create task"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
