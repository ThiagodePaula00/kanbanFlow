"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Activity, X } from "lucide-react";
import { Avatar } from "@/src/components/ui/Avatar";
import { relativeTime } from "@/src/lib/utils";
import type { ActivityEntry } from "@/src/utils/task-types";

type ActivityFeedProps = {
  open: boolean;
  onClose: () => void;
  entries: ActivityEntry[];
};

export function ActivityFeed({ open, onClose, entries }: ActivityFeedProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed right-0 top-0 z-40 flex h-full w-80 flex-col border-l border-white/10 bg-asphalt text-frost"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Activity className="size-4 text-emerald-400" /> Activity
              </h3>
              <button
                onClick={onClose}
                aria-label="Close activity"
                className="rounded p-1 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {entries.length === 0 ? (
                <p className="px-2 py-8 text-center text-sm text-zinc-500">
                  No activity yet.
                </p>
              ) : (
                <ul className="space-y-1">
                  {entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex gap-3 rounded-lg px-2 py-2 hover:bg-white/5"
                    >
                      <Avatar name="kanbanFlow" id={entry.id} size="xs" />
                      <div className="min-w-0">
                        <p className="text-sm leading-snug text-zinc-300">
                          {entry.message}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {relativeTime(entry.at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
