"use client";

import { motion } from "framer-motion";
import { TrendingUp as TrendingUpIcon } from "lucide-react";

const columns = [
  ["Todo", 8],
  ["In progress", 6],
  ["Review", 4],
  ["Done", 18],
];
const widths = ["w-2/5", "w-1/2", "w-1/3", "w-full"];

export default function SprintProgress() {
  return (
    <article className="overflow-hidden rounded-3xl border border-white/10 bg-asphalt p-5 shadow-2xl shadow-black/20 sm:-translate-y-6">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <span className="flex gap-1.5">
          <i className="size-2.5 rounded-full bg-zinc-700" />
          <i className="size-2.5 rounded-full bg-zinc-700" />
          <i className="size-2.5 rounded-full bg-zinc-700" />
        </span>
        <span className="ml-2 text-xs font-medium text-grey-light/75">
          kanbanFlow · Sprint 14
        </span>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-900/50 px-2 py-0.5 text-[10px] font-semibold text-matcha">
          <i className="size-1.5 rounded-full bg-emerald-400" />
          Live
        </span>
      </div>
      <div className="flex items-start justify-between pt-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Sprint velocity
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <strong className="text-3xl font-semibold leading-none tracking-tight text-white">
              87%
            </strong>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-900/50 px-2 py-0.5 text-[10px] font-semibold text-matcha">
              <TrendingUpIcon size={12} />
              +12%
            </span>
          </div>
        </div>
        <span className="grid size-9 place-items-center rounded-xl bg-emerald-900/50 text-matcha">
          <TrendingUpIcon size={18} />
        </span>
      </div>
      <svg
        viewBox="0 0 480 120"
        preserveAspectRatio="none"
        className="mt-3 h-24 w-full"
      >
        <defs>
          <linearGradient id="sprint-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity=".25" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d="M0,92 C52,82 78,40 120,52 C166,66 188,22 236,36 C284,50 308,18 356,28 C404,38 436,60 480,24"
          fill="none"
          stroke="#34d399"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        <path
          d="M0,92 C52,82 78,40 120,52 C166,66 188,22 236,36 C284,50 308,18 356,28 C404,38 436,60 480,24 L480,120 L0,120 Z"
          fill="url(#sprint-area)"
        />
      </svg>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {columns.map(([name, count], index) => (
          <div key={name} className="rounded-xl bg-zinc-800 p-2">
            <span className="text-[9px] text-grey-light/75">{name}</span>
            <p className="mt-1 text-base font-semibold text-white">{count}</p>
            <div className="mt-1 h-1 rounded-full bg-zinc-700">
              <div
                className={`h-full rounded-full bg-emerald-500 ${widths[index]}`}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
