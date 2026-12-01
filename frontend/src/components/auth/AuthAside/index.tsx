"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { PanelGlow } from "@/src/components/Effects/PanelGlow";
import { KanbanDemo } from "../KanbanDemo";

type AuthAsideProps = {
  title?: string;
  subtitle?: string;
};

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Animated companion panel for login/register.
 * Ported from the Template's AuthAside, rebuilt on kanbanFlow's dark/green
 * palette. The logo is text-only and the AI accent uses the complementary
 * plum tone instead of the old lightning mark.
 */
export function AuthAside({
  title = "Plan smarter, ship faster.",
  subtitle = "Turn a one-line goal into a prioritized backlog and keep your whole team moving in real time.",
}: AuthAsideProps) {
  return (
    <aside className="relative hidden self-stretch overflow-hidden border-l border-white/10 bg-emerald-950 lg:flex">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,#065f46_0%,transparent_55%)] opacity-45" />
      <PanelGlow className="mix-blend-screen" />

      <Link
        href="/"
        className="absolute left-8 top-8 z-10 flex items-center gap-2 text-white"
      >
        <span className="text-lg font-bold tracking-tight">
          kanban<span className="text-emerald-300">Flow</span>
        </span>
      </Link>

      <div className="relative z-10 flex w-full flex-col items-center justify-center px-10 py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease }}
          className="w-full max-w-xl"
        >
          <KanbanDemo />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18, ease }}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-plum/30 bg-plum-soft/70 px-3.5 py-1.5 text-xs font-semibold text-plum-bright backdrop-blur"
        >
          <Sparkles className="size-3.5" />
          AI is prioritizing your backlog
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28, ease }}
          className="mt-8 max-w-md text-center"
        >
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-zinc-300">{subtitle}</p>
        </motion.div>
      </div>
    </aside>
  );
}
