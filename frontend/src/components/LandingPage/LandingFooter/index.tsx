import Link from "next/link";
import { Layers as LayersIcon } from "lucide-react";

const footerGroups = [
  {
    title: "Product",
    links: [
      ["Features", "#features"],
      ["How it works", "#how-it-works"],
      ["Built-in AI", "#ai"],
    ],
  },
  {
    title: "Get started",
    links: [
      ["Log in", "/login"],
      ["Create account", "/register"],
      ["Live demo", "/login"],
    ],
  },
];

export default function LandingFooter() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" className="font-semibold text-white">
              <span className="text-lg font-bold tracking-tight">
                kanban<span className="text-emerald-300">Flow</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-grey-light/75">
              The AI-native Kanban that turns goals into shipped work — planning
              less so your team ships more.
            </p>
          </div>
          {footerGroups.map((group) => (
            <div key={group.title}>
              <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-zinc-500">
                {group.title}
              </p>
              <ul className="mt-4 grid gap-2.5">
                {group.links.map(([label, href]) => (
                  <li key={label}>
                    {href.startsWith("/") ? (
                      <Link
                        href={href}
                        className="text-sm text-grey-light/75 transition hover:text-matcha"
                      >
                        {label}
                      </Link>
                    ) : (
                      <a
                        href={href}
                        className="text-sm text-grey-light/75 transition hover:text-matcha"
                      >
                        {label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-zinc-500 sm:flex-row">
          <span>
            © {new Date().getFullYear()} kanbanFlow. All rights reserved.
          </span>
          <span className="inline-flex items-center gap-1.5">
            <LayersIcon size={14} /> Built with the PERN stack
          </span>
        </div>
      </div>
    </footer>
  );
}
