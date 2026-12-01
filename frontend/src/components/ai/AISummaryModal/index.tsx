"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";
import { Modal } from "@/src/components/ui/Modal";
import { aiApi, type AiSummaryResponse } from "@/src/lib/api";
import type { Task } from "@/src/utils/task-types";

type AISummaryModalProps = {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  boardId?: string;
  boardTitle?: string;
};

function Section({
  icon: Icon,
  title,
  items,
  color,
}: {
  icon: typeof FileText;
  title: string;
  items: string[];
  color: string;
}) {
  if (!items.length) return null;
  return (
    <div>
      <h4
        className="mb-2 flex items-center gap-2 text-sm font-semibold"
        style={{ color }}
      >
        <Icon className="size-4" /> {title}
      </h4>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm text-zinc-400">
            <span
              className="mt-1.5 size-1 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function localSummary(tasks: Task[]): AiSummaryResponse {
  const completed = tasks
    .filter((task) => task.column === "Done")
    .map((task) => task.title);
  const inProgress = tasks
    .filter((task) => /progress|doing|review/i.test(task.column))
    .map((task) => task.title);
  const open = tasks.filter(
    (task) => !/done|complete|shipped/i.test(task.column),
  );
  const risks = open
    .filter(
      (task) => task.priority === "Urgent" || task.priority === "High",
    )
    .map((task) => `“${task.title}” is ${task.priority.toLowerCase()} priority`);
  const recommendations = open
    .slice(0, 3)
    .map((task) => `Move “${task.title}” forward`);
  const progress = tasks.length
    ? Math.round((completed.length / tasks.length) * 100)
    : 0;

  return {
    source: "local",
    headline: tasks.length
      ? `The board is ${progress}% complete with ${open.length} open task${
          open.length === 1 ? "" : "s"
        }.`
      : "This board has no tasks yet.",
    completed,
    inProgress,
    risks,
    recommendations,
    progress,
  };
}

export function AISummaryModal({
  open,
  onClose,
  tasks,
  boardId,
  boardTitle,
}: AISummaryModalProps) {
  // Keyed by board so a summary from another board is never shown here.
  const [remote, setRemote] = useState<{
    boardId?: string;
    data: AiSummaryResponse;
  } | null>(null);
  const fallback = useMemo(() => localSummary(tasks), [tasks]);

  useEffect(() => {
    if (!open || !boardId) return;
    let active = true;

    aiApi
      .summary(boardId)
      .then((result) => {
        if (active) setRemote({ boardId, data: result });
      })
      .catch(() => {
        /* The locally computed summary is shown instead. */
      });

    return () => {
      active = false;
    };
  }, [open, boardId]);

  const data =
    remote && remote.boardId === boardId ? remote.data : fallback;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <FileText className="size-5 text-emerald-400" /> AI sprint summary
        </span>
      }
      description={`A quick read on where ${
        boardTitle ? `“${boardTitle}”` : "this board"
      } stands.`}
    >
      <div className="space-y-5">
        <p className="rounded-xl border border-emerald-700/20 bg-emerald-950/40 p-4 text-sm leading-6 text-zinc-200">
          {data.headline}
          {data.source === "local" && (
            <span className="ml-2 text-[10px] uppercase tracking-widest text-zinc-500">
              local
            </span>
          )}
        </p>
        <Section
          icon={CheckCircle2}
          title="Completed"
          items={data.completed}
          color="#34d399"
        />
        <Section
          icon={Clock}
          title="In progress"
          items={data.inProgress}
          color="#fbbf24"
        />
        <Section
          icon={AlertTriangle}
          title="Risks & blockers"
          items={data.risks}
          color="#fb7185"
        />
        <Section
          icon={ArrowRight}
          title="Recommended next steps"
          items={data.recommendations}
          color="#b4a2dd"
        />
      </div>
    </Modal>
  );
}
