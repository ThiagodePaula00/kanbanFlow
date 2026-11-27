"use client";

import { motion } from "framer-motion";
import {
  Command as CommandIcon,
  FileText as FileTextIcon,
  GitBranch as GitBranchIcon,
  LayoutGrid as LayoutGridIcon,
  Users as UsersIcon,
} from "lucide-react";
import { FeaturedAiTile } from "./FeaturedAiTile";
import { FeatureCard } from "./FeatureCard";

const features = [
  {
    icon: GitBranchIcon,
    title: "AI task breakdown",
    description:
      "Expand a complex task into clear, estimable subtasks with one click.",
  },
  {
    icon: FileTextIcon,
    title: "AI sprint summaries",
    description:
      "Get progress reports with completed work, blockers, and risks.",
  },
  {
    icon: UsersIcon,
    title: "Real-time collaboration",
    description:
      "See teammates' updates instantly with live presence and activity.",
  },
  {
    icon: LayoutGridIcon,
    title: "Drag and drop boards",
    description: "Move work across Todo, In Progress, Review, and Done.",
  },
  {
    icon: CommandIcon,
    title: "Quick navigation",
    description:
      "Search tasks, open a board, or jump anywhere in your workspace.",
    accent: "plum" as const,
  },
];

const ease = [0.16, 1, 0.3, 1] as const;
const viewport = { once: true, margin: "-60px" } as const;

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28"
    >
      <motion.header
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewport}
        transition={{ duration: 0.5, ease }}
        className="mx-auto max-w-2xl text-center"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-matcha">
          Features
        </p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          Everything you need to plan and ship
        </h2>
        <p className="mt-4 text-sm leading-6 text-grey-light/75 sm:text-base">
          A focused toolkit that removes busywork so your team can move from
          idea to done, faster.
        </p>
      </motion.header>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:auto-rows-fr lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={{ duration: 0.5, ease }}
          className="sm:col-span-2 lg:row-span-2"
        >
          <FeaturedAiTile />
        </motion.div>
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewport}
            transition={{ duration: 0.45, delay: index * 0.06, ease }}
          >
            <FeatureCard {...feature} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
