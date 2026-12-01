"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/src/context/AuthContext";
import { AuthAside } from "@/src/components/auth/AuthAside";

type AuthPanelProps = { mode: "login" | "register" };

const ease = [0.16, 1, 0.3, 1] as const;

export function AuthPanel({ mode }: AuthPanelProps) {
  const isLogin = mode === "login";
  const router = useRouter();
  const { login, register } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const values = new FormData(event.currentTarget);
    try {
      if (isLogin) {
        await login({
          email: String(values.get("email")),
          password: String(values.get("password")),
        });
      } else {
        await register({
          name: String(values.get("name")),
          email: String(values.get("email")),
          password: String(values.get("password")),
        });
      }
      router.push("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-void text-frost">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="flex flex-col px-5 py-7 sm:px-10 lg:px-12 lg:py-9">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold text-white"
          >
            <span className="text-lg font-bold tracking-tight">
              kanban<span className="text-emerald-300">Flow</span>
            </span>
          </Link>

          <div className="flex flex-1 items-center justify-center py-10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease }}
              className="w-full max-w-md"
            >
              <section className="rounded-2xl border border-white/10 bg-asphalt/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
                <p className="text-[10px] font-bold tracking-[.18em] text-emerald-300">
                  {isLogin ? "WELCOME BACK" : "LET'S GET STARTED"}
                </p>
                <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
                  {isLogin ? "Good to see you." : "Make space for good work."}
                </h1>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {isLogin
                    ? "Sign in to pick up where your team left off."
                    : "Create your free workspace and bring your team together."}
                </p>
                <form onSubmit={handleSubmit} className="mt-7 grid gap-4">
                  {!isLogin && (
                    <label className="grid gap-2 text-xs font-medium text-zinc-300">
                      Your name
                      <input
                        className="h-11 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-900/60"
                        name="name"
                        placeholder="Your full name"
                        autoComplete="name"
                        required
                      />
                    </label>
                  )}
                  <label className="grid gap-2 text-xs font-medium text-zinc-300">
                    Work email
                    <input
                      className="h-11 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-900/60"
                      name="email"
                      type="email"
                      placeholder="you@company.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label className="grid gap-2 text-xs font-medium text-zinc-300">
                    Password
                    <input
                      className="h-11 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-900/60"
                      type="password"
                      name="password"
                      placeholder={isLogin ? "Your password" : "At least 8 characters"}
                      autoComplete={isLogin ? "current-password" : "new-password"}
                      required
                    />
                  </label>
                  {error && (
                    <p role="alert" className="text-sm text-red-300">
                      {error}
                    </p>
                  )}
                  <button
                    disabled={submitting}
                    className="mt-1 h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-bright focus-ring disabled:opacity-60"
                  >
                    {submitting
                      ? "Please wait…"
                      : isLogin
                        ? "Log in"
                        : "Create your account"}
                  </button>
                </form>
                <p className="mt-6 text-center text-xs text-zinc-400">
                  {isLogin ? "New to kanbanFlow?" : "Already have an account?"}{" "}
                  <Link
                    className="font-semibold text-brand-bright hover:text-matcha"
                    href={isLogin ? "/register" : "/login"}
                  >
                    {isLogin ? "Create an account" : "Log in"}
                  </Link>
                </p>
              </section>
            </motion.div>
          </div>
        </section>

        <AuthAside
          title={isLogin ? "Welcome back to kanbanFlow" : "Start shipping with AI"}
          subtitle={
            isLogin
              ? "Log in and pick up right where you and your team left off."
              : "Join teams turning one-line goals into shipped work."
          }
        />
      </div>
    </main>
  );
}
