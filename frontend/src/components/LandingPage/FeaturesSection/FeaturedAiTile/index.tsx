"use client";

import { motion } from "framer-motion";
import { Sparkles as SparklesIcon } from "lucide-react";

const generatedTasks = [
  "Set up referral rewards",
  "Build the invite flow",
  "Track conversions",
];

const ease = [0.16, 1, 0.3, 1] as const;

export function FeaturedAiTile() {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-emerald-800 p-7 text-white shadow-xl shadow-black/20 lg:p-8">
      <div className="relative">
        <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-matcha/70">
          Built-in AI
        </p>
        <div className="mt-4 flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-matcha">
            <SparklesIcon size={22} />
          </span>
          <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
            AI task generation
          </h3>
        </div>
        <p className="mt-4 max-w-md text-sm leading-6 text-white/75">
          Describe a goal in one line and get a prioritized, ready-to-refine
          backlog in seconds.
        </p>
      </div>
      <div className="relative mt-8 rounded-2xl border border-white/10 bg-void/30 p-4">
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
          <SparklesIcon size={15} className="shrink-0 text-matcha" />
          <span className="flex-1 truncate text-xs text-white/80">
            Launch a referral program
          </span>
          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-950">
            Generate
          </span>
        </div>
        <div className="mt-3 grid gap-2">
          {generatedTasks.map((task, index) => (
            <motion.div
              key={task}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: 0.15 + index * 0.1, ease }}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-white/90"
            >
              <i className="size-2 rounded-full bg-emerald-300" />
              {task}
            </motion.div>
          ))}
        </div>
      </div>
    </article>
  );
}
