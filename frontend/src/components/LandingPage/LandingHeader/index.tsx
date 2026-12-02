"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu as MenuIcon, X as XIcon } from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";

const links = [
  ["Features", "#features"],
  ["How it works", "#how-it-works"],
  ["AI", "#ai"],
] as const;

export default function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  const scrollToTop = () => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div
        className={`w-full max-w-5xl border border-white/10 bg-void/85 backdrop-blur-md shadow-2xl ${
          menuOpen ? "rounded-3xl" : "rounded-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-6">
          {/* Logo que rola para o topo */}
          <Link
            href="#"
            onClick={scrollToTop}
            className="flex items-center gap-2 font-semibold text-white"
          >
            <span className="text-lg font-bold tracking-tight">
              kanban<span className="text-emerald-300">Flow</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="rounded-full px-4 py-2 text-sm font-medium text-grey-light/75 transition hover:bg-white/5 hover:text-matcha"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            {user ? (
              <>
                <button
                  onClick={logout}
                  className="rounded-full px-4 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
                >
                  Log out
                </button>
                <Link
                  href="/dashboard"
                  className="rounded-full bg-emerald-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 shadow-sm"
                >
                  Go to workspace
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-emerald-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 shadow-sm"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid size-9 place-items-center rounded-full text-zinc-200 hover:bg-white/5 sm:hidden"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <XIcon size={19} /> : <MenuIcon size={19} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="grid gap-1 border-t border-white/10 px-4 py-3 sm:hidden animate-in fade-in duration-200">
            {links.map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5"
              >
                {label}
              </a>
            ))}
            {user ? (
              <>
                <button
                  onClick={() => {
                    void logout();
                    setMenuOpen(false);
                  }}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-300 hover:bg-white/5"
                >
                  Log out
                </button>
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 rounded-xl bg-emerald-700 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-emerald-600"
                >
                  Go to workspace
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 rounded-xl bg-emerald-700 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-emerald-600"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}