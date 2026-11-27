"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight as ArrowRightIcon,
  Layers3 as Layers3Icon,
  Rocket as RocketIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: Layers3Icon,
    title: "Create a board",
    copy: "Start with a clean board and shape it around the work your team needs to do.",
  },
  {
    number: "02",
    icon: SparklesIcon,
    title: "Give AI a goal",
    copy: "Turn a rough product idea into a clear, ready-to-work backlog.",
  },
  {
    number: "03",
    icon: RocketIcon,
    title: "Collaborate and ship",
    copy: "Share ownership, keep momentum visible, and celebrate the finished work.",
  },
] as const;

const ease = [0.16, 1, 0.3, 1] as const;
const viewport = { once: true, margin: "-60px" } as const;

export default function HowItWorks() {
  return (
    <section
      className="border-y border-white/10 bg-linear-to-b from-emerald-950/20 via-zinc-900/70 to-zinc-950 px-5 py-20 sm:px-8 sm:py-24"
      id="how-it-works"
    >
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={{ duration: 0.5, ease }}
          className="text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-900/40 px-3 py-1.5 text-[10px] font-semibold tracking-widest text-emerald-200">
            SIMPLE BY DESIGN
          </span>
          <h2 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            From first thought
            <br />
            to <span className="text-matcha">finished.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-grey-light/75">
            Give every good idea a clear next step.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map(({ number, icon: Icon, title, copy }, index) => {
            const isEven = index % 2 === 0;
            const iconContainerStyle = isEven
              ? "border-emerald-500/20 bg-emerald-700/70 text-matcha"
              : "border-emerald-500/20 bg-emerald-700/70 text-emerald-100";

            return (
              <motion.article
                key={number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.5, delay: index * 0.08, ease }}
                className="rounded-2xl border border-white/10 bg-asphalt p-6 shadow-xl shadow-black/20"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`grid size-11 place-items-center rounded-xl border ${iconContainerStyle}`}
                  >
                    <Icon size={19} />
                  </span>
                  <span className="text-xs font-bold tracking-widest text-zinc-500">
                    STEP {number}
                  </span>
                </div>
                <h3 className="mt-7 text-lg font-semibold text-white">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-grey-light/75">
                  {copy}
                </p>
              </motion.article>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={{ duration: 0.45, delay: 0.15, ease }}
          className="mt-10 text-center"
        >
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-600"
          >
            Build your first board <ArrowRightIcon size={15} />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
