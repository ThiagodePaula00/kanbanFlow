"use client";
import Link from "next/link";
import {
  Bell as BellIcon,
  LayoutGrid as LayoutGridIcon,
  Menu as MenuIcon,
  X as XIcon,
} from "lucide-react";
import { useState } from "react";

const links = [
  ["Overview", "/dashboard"],
  ["My tasks", "/my-tasks"],
  ["Calendar", "/calendar"],
  ["Settings", "/settings"],
];

export function MobileHeader({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="relative z-20 flex h-14 items-center justify-between border-b border-white/10 bg-zinc-900/90 px-4 backdrop-blur md:hidden">
      <Link
        href="/"
        className="flex items-center gap-2 font-semibold text-white"
      >
      <span className="text-lg font-bold tracking-tight">
        kanban<span className="text-emerald-300">Flow</span>
      </span>
      
      </Link>
      <span className="text-xs text-zinc-400">{title}</span>
      <div className="flex items-center gap-3">
        <button aria-label="Notifications" className="text-zinc-400">
          <BellIcon size={17} />
        </button>
        <button
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
          className="text-zinc-300"
        >
          {open ? <XIcon size={18} /> : <MenuIcon size={18} />}
        </button>
      </div>
      {open && (
        <nav className="absolute inset-x-3 top-full mt-2 grid gap-1 rounded-xl border border-white/10 bg-zinc-900 p-2 shadow-xl">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-zinc-300 hover:bg-white/5"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
