"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight as ArrowRightIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";
import { PanelGlow } from "@/src/components/Effects/PanelGlow";
import ProjectShowcase from "../ProjectShowcase";
import LandingStats from "../LandingStats";

const ease = [0.16, 1, 0.3, 1] as const;

export default function HeroSection() {
  return (
    <section className="px-3 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-7">
      <div className="mx-auto max-w-352 pt-16">
        <div className="relative overflow-hidden rounded-4xl bg-emerald-800 px-5 pb-44 pt-14 text-center shadow-2xl shadow-black/30 sm:rounded-[2.5rem] sm:pb-52 sm:pt-20">
          <PanelGlow />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease }}
            className="relative z-10 mx-auto max-w-3xl text-white"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-50">
              <SparklesIcon size={14} /> AI-native project management
            </span>
            <h1 className="mx-auto mt-6 max-w-2xl text-[clamp(36px,5.4vw,62px)] font-semibold leading-[1.04] tracking-tight">
              Plan smarter, ship faster with AI
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/80 sm:text-lg">
              kanbanFlow turns a one-line goal into a prioritized backlog and
              keeps your whole team moving — so you plan less and ship more.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 rounded-full border-white/30 px-7 text-sm font-semibold text-emerald-900 shadow-lg shadow-black/20 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                Start now — it&apos;s free <ArrowRightIcon size={16} />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-full border border-white/30 bg-black/10 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Live demo
              </Link>
            </div>
            <p className="mt-4 text-xs text-white/65">
              Free for small teams · No credit card required
            </p>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18, ease }}
        >
          <ProjectShowcase />
        </motion.div>
        <LandingStats />
      </div>
    </section>
  );
}
