"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckSquare,
  CornerDownLeft,
  LayoutDashboard,
  ListTodo,
  Search,
  Users,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { Task } from "@/src/utils/task-types";

type Item = {
  id: string;
  label: string;
  sub?: string;
  icon: typeof Search;
  onSelect: () => void;
};

type CommandMenuProps = {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  onTaskSelect: (task: Task) => void;
};

export function CommandMenu({
  open,
  onClose,
  tasks,
  onTaskSelect,
}: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => router.push(href);
    const navigation: Item[] = [
      {
        id: "dashboard",
        label: "Go to overview",
        icon: LayoutDashboard,
        onSelect: go("/dashboard"),
      },
      {
        id: "my-tasks",
        label: "Go to My tasks",
        icon: ListTodo,
        onSelect: go("/my-tasks"),
      },
      {
        id: "calendar",
        label: "Go to Calendar",
        icon: Calendar,
        onSelect: go("/calendar"),
      },
      { id: "team", label: "Go to Team", icon: Users, onSelect: go("/team") },
    ];
    const taskItems: Item[] = tasks.map((task) => ({
      id: `task-${task.id}`,
      label: task.title,
      sub: task.column,
      icon: CheckSquare,
      onSelect: () => onTaskSelect(task),
    }));
    const all = [...navigation, ...taskItems];
    const term = query.trim().toLowerCase();
    if (!term) return all.slice(0, 9);
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(term) ||
        item.sub?.toLowerCase().includes(term),
    );
  }, [onTaskSelect, query, router, tasks]);

  const close = () => {
    setQuery("");
    setActive(0);
    onClose();
  };

  const run = (item?: Item) => {
    if (!item) return;
    close();
    item.onSelect();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(items[active]);
    } else if (event.key === "Escape") {
      close();
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-60 flex items-start justify-center p-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={close}
          />
          <motion.div
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-asphalt shadow-2xl shadow-black/50"
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4">
              <Search className="size-4 text-zinc-500" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Search tasks or jump to a page…"
                className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
              />
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-zinc-500">
                  No results
                </p>
              ) : (
                items.map((item, index) => (
                  <button
                    key={item.id}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => run(item)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition",
                      active === index
                        ? "bg-emerald-950/60 text-emerald-200"
                        : "text-zinc-400 hover:bg-white/5",
                    )}
                  >
                    <item.icon className="size-4" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.sub && (
                      <span className="text-[11px] text-zinc-600">
                        {item.sub}
                      </span>
                    )}
                    {active === index && (
                      <CornerDownLeft className="size-3.5 text-zinc-500" />
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
