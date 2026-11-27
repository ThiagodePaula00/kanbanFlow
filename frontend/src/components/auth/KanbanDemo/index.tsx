"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";

type Card = {
  title: string;
  meta: string;
  dot: string;
  initials: string;
  avatar: string;
};

const CARDS: Record<number, Card> = {
  1: {
    title: "Design checkout flow",
    meta: "High",
    dot: "bg-rose-400",
    initials: "AM",
    avatar: "bg-emerald-900 text-emerald-200",
  },
  2: {
    title: "Integrate payments",
    meta: "Urgent",
    dot: "bg-amber-400",
    initials: "JL",
    avatar: "bg-plum-soft text-plum-bright",
  },
  3: {
    title: "Set up analytics",
    meta: "Medium",
    dot: "bg-sky-400",
    initials: "SK",
    avatar: "bg-emerald-900 text-emerald-200",
  },
  4: {
    title: "Write API tests",
    meta: "Low",
    dot: "bg-emerald-400",
    initials: "TR",
    avatar: "bg-amber-950 text-amber-200",
  },
  5: {
    title: "Review launch copy",
    meta: "Medium",
    dot: "bg-amber-400",
    initials: "AM",
    avatar: "bg-emerald-900 text-emerald-200",
  },
  6: {
    title: "Ship sprint summary",
    meta: "High",
    dot: "bg-plum", // complementary accent, used sparingly
    initials: "JL",
    avatar: "bg-plum-soft text-plum-bright",
  },
};

const COLUMNS = ["To do", "In progress", "Done"] as const;
type ColumnName = (typeof COLUMNS)[number];

const INITIAL_BOARD: Record<ColumnName, number[]> = {
  "To do": [3, 6],
  "In progress": [1, 2],
  Done: [4, 5],
};

const spring = { type: "spring" as const, stiffness: 380, damping: 32 };

type KanbanDemoProps = {
  className?: string;
};

/**
 * Small self-animating board used beside the auth form.
 * Cards glide between columns using shared layout, matching the Template's
 * "picked up" feel without leaving kanbanFlow's dark visual language.
 */
export function KanbanDemo({ className = "" }: KanbanDemoProps) {
  const layoutScope = useId().replace(/:/g, "");
  const [board, setBoard] = useState(INITIAL_BOARD);
  const [movingId, setMovingId] = useState<number | null>(null);
  const boardRef = useRef(INITIAL_BOARD);
  const sourceRef = useRef(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const previous = boardRef.current;
      let source = sourceRef.current;
      let guard = 0;
      while (previous[COLUMNS[source]].length === 0 && guard < COLUMNS.length) {
        source = (source + 1) % COLUMNS.length;
        guard += 1;
      }
      const from = COLUMNS[source];
      if (previous[from].length === 0) return;
      const to = COLUMNS[(source + 1) % COLUMNS.length];
      const moving = previous[from][0];
      sourceRef.current = (source + 1) % COLUMNS.length;
      const next = {
        ...previous,
        [from]: previous[from].slice(1),
        [to]: [...previous[to], moving],
      };
      boardRef.current = next;
      setBoard(next);
      setMovingId(moving);
    }, 2400);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (movingId == null) return;
    const timer = window.setTimeout(() => setMovingId(null), 700);
    return () => window.clearTimeout(timer);
  }, [movingId]);

  return (
    <LayoutGroup id={layoutScope}>
      <div className={`grid grid-cols-3 gap-2.5 ${className}`}>
        {COLUMNS.map((column) => (
          <div
            key={column}
            className="rounded-2xl border border-white/10 bg-white/5 p-2.5 backdrop-blur-sm"
          >
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold text-zinc-200">{column}</span>
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/10 px-1.5 text-[10px] font-semibold text-zinc-300">
                {board[column].length}
              </span>
            </div>

            <div className="flex min-h-71.5 flex-col gap-2">
              {board[column].map((id) => {
                const card = CARDS[id];
                const isMoving = id === movingId;
                return (
                  <motion.div
                    key={id}
                    layout
                    layoutId={`${layoutScope}-card-${id}`}
                    transition={spring}
                  >
                    <motion.article
                      animate={
                        isMoving
                          ? { scale: 1.05, rotate: -2.5 }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.28, ease: "easeOut" }}
                      className={`rounded-xl border border-white/10 bg-asphalt p-2.5 ${
                        isMoving
                          ? "relative z-10 border-emerald-500/40 shadow-xl shadow-black/40 ring-1 ring-emerald-400/40"
                          : "shadow-lg shadow-black/10"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <i className={`size-1.5 rounded-full ${card.dot}`} />
                        <span className="text-[9px] font-medium text-zinc-400">
                          {card.meta}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-4 text-zinc-100">
                        {card.title}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2">
                        <span
                          className={`grid size-5 place-items-center rounded-full text-[7px] font-bold ${card.avatar}`}
                        >
                          {card.initials}
                        </span>
                        <span className="h-1 w-8 rounded-full bg-white/10" />
                      </div>
                    </motion.article>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </LayoutGroup>
  );
}
