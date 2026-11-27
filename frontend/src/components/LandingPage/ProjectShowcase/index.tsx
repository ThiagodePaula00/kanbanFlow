"use client";

import { motion } from "framer-motion";
import AIGeneratedTasks from "./AIGeneratedTasks";
import SprintProgress from "./SprintProgress";
import SprintSnapshot from "./SprintSnapshot";

const ease = [0.16, 1, 0.3, 1] as const;

export default function ProjectShowcase() {
  return (
    <div className="relative z-10 mx-auto -mt-36 max-w-6xl px-2 sm:-mt-44">
      <div className="grid items-end gap-4 sm:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25, ease }}
          className="sm:col-span-3"
        >
          <SprintSnapshot />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.32, ease }}
          className="sm:col-span-6"
        >
          <SprintProgress />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4, ease }}
          className="sm:col-span-3"
        >
          <AIGeneratedTasks />
        </motion.div>
      </div>
    </div>
  );
}
