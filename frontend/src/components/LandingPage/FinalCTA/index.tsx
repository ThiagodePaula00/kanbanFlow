"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight as ArrowRightIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";
import { PanelGlow } from "@/src/components/Effects/PanelGlow";

const avatars = ["AR", "MJ", "SK", "TL"];
const ease = [0.16, 1, 0.3, 1] as const;
const viewport = { once: true, margin: "-60px" } as const;

export default function FinalCTA() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewport}
        transition={{ duration: 0.5, ease }}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-emerald-800 px-5 py-14 text-center sm:px-10 sm:py-20"
      >
        <PanelGlow intensity="soft" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-900/50 px-3.5 py-1.5 text-xs font-semibold text-matcha">
            <SparklesIcon size={14} /> Start in seconds
          </span>
          <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            Ready to <span className="text-matcha">ship faster?</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-grey-light/75 sm:text-base">
            Join teams turning goals into shipped work with an AI-native Kanban.
            Free to start.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              Start for free <ArrowRightIcon size={15} />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-full border border-white/15 px-6 text-sm font-semibold text-zinc-200 hover:bg-white/5"
            >
              Live demo
            </Link>
          </div>
          <div className="mt-7 flex items-center justify-center gap-3">
            <div className="flex -space-x-2">
              {avatars.map((avatar) => (
                <span
                  key={avatar}
                  className="grid size-8 place-items-center rounded-full border-2 border-zinc-900 bg-emerald-900 text-[9px] font-semibold text-matcha"
                >
                  {avatar}
                </span>
              ))}
            </div>
            <p className="text-xs text-grey-light/75">
              Loved by <strong className="text-white">2,500+</strong> teams
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
