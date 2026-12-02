"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, X } from "lucide-react";
import { Avatar } from "@/src/components/ui/Avatar";
import { boardApi, type ActivityLog } from "@/src/lib/api";
import { connectSocket } from "@/src/lib/socket";
import { relativeTime } from "@/src/lib/utils";
import type { ActivityEntry } from "@/src/utils/task-types";

type ActivityFeedProps = {
  open: boolean;
  onClose: () => void;
  entries: ActivityEntry[];
  boardId?: string;
};

const toEntry = (entry: ActivityLog): ActivityEntry => ({
  id: entry.id,
  message: entry.message,
  at: entry.at,
  user: entry.user ?? null,
});

export function ActivityFeed({
  open,
  onClose,
  entries,
  boardId,
}: ActivityFeedProps) {
  // The persisted feed wins once loaded; `entries` is the live board state
  // that useBoard already keeps in sync, used as the instant fallback.
  const [remote, setRemote] = useState<{
    boardId: string;
    items: ActivityEntry[];
  } | null>(null);
  const entriesRef = useRef(entries);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  const items = boardId && remote?.boardId === boardId ? remote.items : entries;

  // Always pull the persisted feed when the panel opens so it is current.
  useEffect(() => {
    if (!open || !boardId) return;
    let active = true;

    boardApi
      .activity(boardId)
      .then((list) => {
        if (active) setRemote({ boardId, items: list.map(toEntry) });
      })
      .catch(() => {
        /* Keep the entries already on screen when the API is unavailable. */
      });

    return () => {
      active = false;
    };
  }, [open, boardId]);

  // Live entries keep the panel current while it stays mounted.
  useEffect(() => {
    if (!boardId) return;
    const activeBoardId = boardId;

    const socket = connectSocket();
    const onNew = (entry: ActivityEntry) => {
      // Ignore events that belong to another board so a shared socket never
      // mixes activity feeds.
      if (entry.boardId && entry.boardId !== activeBoardId) return;
      setRemote((current) => ({
        boardId: activeBoardId,
        items: [
          entry,
          ...(current?.boardId === activeBoardId
            ? current.items
            : entriesRef.current),
        ].slice(0, 80),
      }));
    };

    socket.on("activity:created", onNew);
    return () => {
      socket.off("activity:created", onNew);
    };
  }, [boardId]);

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
            transition={{
              type: "tween",
              duration: 0.28,
              ease: [0.16, 1, 0.3, 1],
            }}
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
              {items.length === 0 ? (
                <p className="px-2 py-8 text-center text-sm text-zinc-500">
                  No activity yet.
                </p>
              ) : (
                <ul className="space-y-1">
                  {items.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex gap-3 rounded-lg px-2 py-2 hover:bg-white/5"
                    >
                      <Avatar
                        name={entry.user?.name ?? "kanbanFlow"}
                        id={entry.user?.id ?? entry.id}
                        src={entry.user?.avatar}
                        size="xs"
                      />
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
