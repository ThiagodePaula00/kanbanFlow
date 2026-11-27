"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight as ArrowRightIcon,
  Check as CheckIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";

const points = [
  "Generate a full backlog from a one-line goal",
  "Break any task into clear subtasks instantly",
  "Summarize sprint progress, blockers, and risks",
];
const tasks = [
  {
    title: "Design cart and checkout UI",
    priority: "High",
    color: "bg-orange-400",
  },
  {
    title: "Integrate payment processing",
    priority: "Urgent",
    color: "bg-rose-400",
  },
  {
    title: "Order confirmation emails",
    priority: "Medium",
    color: "bg-amber-400",
  },
  { title: "Address validation", priority: "Low", color: "bg-sky-400" },
];

const ease = [0.16, 1, 0.3, 1] as const;
const viewport = { once: true, margin: "-60px" } as const;

export default function AISpotlight() {
  return (
    <section
      id="ai"
      className="relative scroll-mt-20 overflow-hidden bg-emerald-800 py-20 text-white sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <motion.span
          className="absolute left-[-10%] top-[10%] h-64 w-[52%] rounded-full bg-emerald-400/10 blur-3xl"
          animate={{ x: [0, 28, 0], y: [0, 20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.span
          className="absolute right-[-8%] bottom-[-10%] h-72 w-[46%] rounded-full bg-plum/10 blur-3xl"
          animate={{ x: [0, -20, 0], y: [0, -16, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={{ duration: 0.5, ease }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-matcha/70">
            Built-in AI
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            AI that does the busywork
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-white/75">
            Stop staring at an empty board. kanbanFlow plans, breaks down, and
            reports on work so your team can focus on shipping.
          </p>
          <ul className="mt-7 grid gap-3">
            {points.map((point, index) => (
              <motion.li
                key={point}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={viewport}
                transition={{ duration: 0.4, delay: index * 0.07, ease }}
                className="flex items-center gap-3 text-sm text-white/90"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10">
                  <CheckIcon size={14} />
                </span>
                {point}
              </motion.li>
            ))}
          </ul>
          <Link
            href="/register"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-600"
          >
            Try it free <ArrowRightIcon size={15} />
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={{ duration: 0.55, delay: 0.1, ease }}
          className="rounded-2xl border border-white/15 bg-void/40 p-4 shadow-xl sm:p-5"
        >
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-plum-soft text-plum-bright">
              <SparklesIcon size={14} />
            </span>
            <span className="flex-1 truncate text-xs text-white/85">
              Build an e-commerce checkout flow
            </span>
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-950">
              Generate
            </span>
          </div>
          <p className="mb-2 mt-5 text-[10px] font-semibold uppercase tracking-widest text-white/55">
            Generated tasks
          </p>
          <div className="grid gap-2">
            {tasks.map((task, index) => (
              <motion.div
                key={task.title}
                initial={{ opacity: 0, x: 10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={viewport}
                transition={{ duration: 0.4, delay: 0.2 + index * 0.08, ease }}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
              >
                <i className={`size-2 shrink-0 rounded-full ${task.color}`} />
                <span className="flex-1 truncate text-xs text-white/90">
                  {task.title}
                </span>
                <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold text-white/75">
                  {task.priority}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
