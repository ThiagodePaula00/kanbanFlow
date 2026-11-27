import Link from "next/link";
import {
  ArrowLeft as ArrowLeftIcon,
} from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col bg-zinc-950 px-5 py-7 text-zinc-100">
      <Link
        href="/"
        className="mx-auto flex w-full max-w-5xl items-center gap-2.5 font-bold text-white"
      >
      <span className="text-lg font-bold tracking-tight">
        kanban<span className="text-emerald-300">Flow</span>
      </span>
      </Link>
      <section className="relative m-auto w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/80 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-12">
        <span className="pointer-events-none absolute -right-2 -top-10 text-9xl font-black tracking-tighter text-white/4">
          404
        </span>
        <p className="relative text-[10px] font-bold tracking-[.18em] text-emerald-300">
          WRONG TURN
        </p>
        <h1 className="relative mt-4 max-w-sm text-3xl font-bold tracking-tight text-white sm:text-4xl">
          This page isn’t on the board.
        </h1>
        <p className="relative mt-4 max-w-md text-sm leading-6 text-zinc-400">
          The page may have moved, or the address may be mistyped. Let’s get you
          back to your workspace.
        </p>
        <Link
          href="/"
          className="relative mt-7 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
        >
          <ArrowLeftIcon size={15} /> Back to kanbanFlow
        </Link>
      </section>
    </main>
  );
}
