"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Modal } from "@/src/components/ui/Modal";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { Select } from "@/src/components/ui/Select";
import { PriorityBadge } from "@/src/components/ui/Badge";
import { aiApi, type AiSuggestion } from "@/src/lib/api";
import type { BoardColumn, Task } from "@/src/utils/task-types";

const GENERATED: AiSuggestion[] = [
  {
    title: "Design cart & checkout UI",
    description: "Wireframe and build the multi-step checkout.",
    priority: "High",
  },
  {
    title: "Integrate Stripe payments",
    description: "Add Stripe Elements and handle webhooks.",
    priority: "Urgent",
  },
  {
    title: "Build order confirmation emails",
    description: "Transactional email on successful purchase.",
    priority: "Medium",
  },
  {
    title: "Add address validation",
    description: "Validate shipping addresses at entry.",
    priority: "Low",
  },
  {
    title: "Cart persistence",
    description: "Persist the cart across sessions.",
    priority: "Medium",
  },
  {
    title: "Apply discount codes",
    description: "Support promo codes at checkout.",
    priority: "High",
  },
  {
    title: "Order history page",
    description: "Let users review past orders.",
    priority: "Low",
  },
  {
    title: "Inventory checks",
    description: "Block checkout for out-of-stock items.",
    priority: "High",
  },
];

type AIGenerateModalProps = {
  open: boolean;
  onClose: () => void;
  columns: BoardColumn[];
  defaultColumn: string;
  boardId?: string;
  onCreate: (tasks: Array<Partial<Task>>) => Promise<void> | void;
};

export function AIGenerateModal({
  open,
  onClose,
  columns,
  defaultColumn,
  boardId,
  onCreate,
}: AIGenerateModalProps) {
  const [goal, setGoal] = useState("");
  const [count, setCount] = useState(6);
  const [column, setColumn] = useState(defaultColumn);
  const [loading, setLoading] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);
  const [suggestions, setSuggestions] = useState<AiSuggestion[] | null>(null);

  useEffect(() => {
    if (open) {
      setGoal("");
      setSuggestions(null);
      setUsedFallback(false);
      setColumn(defaultColumn || columns[0]?.name || "To do");
    }
  }, [open, defaultColumn, columns]);

  const generate = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!goal.trim()) return;
    setLoading(true);

    try {
      if (!boardId) throw new Error("offline");
      const result = await aiApi.generateTasks(boardId, {
        goal: goal.trim(),
        count,
      });
      setSuggestions(result.tasks);
      setUsedFallback(result.source === "local");
    } catch {
      setSuggestions(GENERATED.slice(0, count));
      setUsedFallback(true);
    } finally {
      setLoading(false);
    }
  };

  const addAll = async () => {
    if (!suggestions) return;
    setLoading(true);
    await onCreate(suggestions.map((task) => ({ ...task, column })));
    setLoading(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <Sparkles className="size-5 text-plum-bright" /> AI task generator
        </span>
      }
      description="Describe a goal and draft a backlog in seconds."
    >
      <form onSubmit={generate} className="space-y-4">
        <Input
          label="Project goal"
          placeholder="e.g. Build an e-commerce checkout flow"
          autoFocus
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Number of tasks"
            value={count}
            onChange={(value) => setCount(Number(value))}
          >
            {[4, 6, 8].map((value) => (
              <option key={value} value={value}>
                {value} tasks
              </option>
            ))}
          </Select>
          <Select
            label="Add to column"
            value={column}
            onChange={setColumn}
          >
            {columns.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>
        {!suggestions && (
          <Button type="submit" className="w-full" loading={loading}>
            <Sparkles className="size-4" /> Generate tasks
          </Button>
        )}
      </form>

      {loading && !suggestions && (
        <div className="mt-5 flex items-center justify-center gap-2 py-8 text-sm text-zinc-400">
          <Loader2 className="size-5 animate-spin text-emerald-400" /> Thinking…
        </div>
      )}

      {suggestions && (
        <div className="mt-5 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 tabular">
            {suggestions.length} suggested tasks
            {usedFallback && (
              <span className="ml-2 normal-case tracking-normal text-zinc-600">
                (local suggestions)
              </span>
            )}
          </p>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {suggestions.map((task) => (
              <div
                key={task.title}
                className="rounded-xl border border-white/10 bg-black/20 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-100">{task.title}</p>
                  <PriorityBadge priority={task.priority} />
                </div>
                {task.description && (
                  <p className="mt-1 text-xs text-zinc-500">{task.description}</p>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => generate()} disabled={loading}>
              Regenerate
            </Button>
            <Button onClick={addAll} loading={loading}>
              <Check className="size-4" /> Add all to {column}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
