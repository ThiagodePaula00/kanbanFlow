"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";
import { Modal } from "@/src/components/ui/Modal";
import type { Task } from "@/src/utils/task-types";

type AISummaryModalProps = {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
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

export function AISummaryModal({ open, onClose, tasks }: AISummaryModalProps) {
  const completed = tasks
    .filter((task) => task.column === "Done")
    .map((task) => task.title);
  const inProgress = tasks
    .filter((task) => task.column === "In progress")
    .map((task) => task.title);
  const risks = tasks
    .filter(
      (task) =>
        task.column !== "Done" &&
        (task.priority === "Urgent" || task.priority === "High"),
    )
    .map((task) => `“${task.title}” is ${task.priority.toLowerCase()} priority`);
  const next = tasks
    .filter((task) => task.column !== "Done")
    .slice(0, 3)
    .map((task) => `Move “${task.title}” forward`);
  const progress = tasks.length
    ? Math.round((completed.length / tasks.length) * 100)
    : 0;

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
      description="A quick read on where the board stands."
    >
      <div className="space-y-5">
        <p className="rounded-xl border border-emerald-700/20 bg-emerald-950/40 p-4 text-sm leading-6 text-zinc-200">
          The board is <strong className="text-emerald-300">{progress}% complete</strong>.
          {inProgress.length > 0
            ? ` ${inProgress.length} task${inProgress.length === 1 ? " is" : "s are"} moving forward.`
            : " Nothing is in progress right now."}
          {risks.length > 0
            ? ` ${risks.length} high-priority item${risks.length === 1 ? "" : "s"} need attention.`
            : " No high-priority blockers."}
        </p>
        <Section
          icon={CheckCircle2}
          title="Completed"
          items={completed}
          color="#34d399"
        />
        <Section
          icon={Clock}
          title="In progress"
          items={inProgress}
          color="#fbbf24"
        />
        <Section
          icon={AlertTriangle}
          title="Risks & blockers"
          items={risks}
          color="#fb7185"
        />
        <Section
          icon={ArrowRight}
          title="Recommended next steps"
          items={next}
          color="#b4a2dd"
        />
      </div>
    </Modal>
  );
}
