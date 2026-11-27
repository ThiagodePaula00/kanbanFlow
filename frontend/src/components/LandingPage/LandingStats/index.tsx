"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Gauge as GaugeIcon,
  Star as StarIcon,
  Users as UsersIcon,
} from "lucide-react";

const stats = [
  { icon: UsersIcon, value: "2,500+", label: "Teams planning with AI" },
  { icon: GaugeIcon, value: "40%", label: "Faster sprint planning" },
  { icon: StarIcon, value: "4.9/5", label: "Average team rating" },
];

const ease = [0.16, 1, 0.3, 1] as const;
const viewport = { once: true, margin: "-60px" } as const;

export default function LandingStats() {
  return (
    <section className="mx-auto mt-16 max-w-6xl px-2 sm:mt-20">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewport}
        transition={{ duration: 0.5, ease }}
        className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end"
      >
        <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          Real results for teams that{" "}
          <span className="text-matcha">ship faster</span>
        </h2>
        <Link
          href="/register"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white transition hover:bg-emerald-600"
        >
          Start free trial
        </Link>
      </motion.div>
      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        {stats.map(({ icon: Icon, value, label }, index) => (
          <motion.article
            key={label}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewport}
            transition={{ duration: 0.45, delay: index * 0.07, ease }}
            className="flex items-center gap-4 rounded-2xl border border-white/10 bg-asphalt p-5"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-900/50 text-matcha">
              <Icon size={21} />
            </span>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-white">
                {value}
              </p>
              <p className="mt-1 text-xs text-grey-light/75">{label}</p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
