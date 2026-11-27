"use client";

import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/src/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline" | "soft";
  size?: "sm" | "md" | "lg" | "icon" | "iconSm";
  loading?: boolean;
};

const variants = {
  primary:
    "bg-brand text-white shadow-lg shadow-emerald-950/40 hover:bg-brand-bright",
  secondary:
    "border border-white/10 bg-white/5 text-zinc-100 hover:border-white/20 hover:bg-white/10",
  ghost: "text-zinc-400 hover:bg-white/5 hover:text-white",
  danger: "bg-rose-600 text-white shadow-lg shadow-rose-950/30 hover:bg-rose-500",
  outline:
    "border border-white/15 bg-transparent text-zinc-200 hover:border-emerald-600/60 hover:bg-white/5",
  soft: "bg-emerald-950/60 text-matcha hover:bg-emerald-900/70",
};

const sizes = {
  sm: "h-8 gap-1.5 px-3.5 text-xs",
  md: "h-10 gap-2 px-5 text-sm",
  lg: "h-12 gap-2 px-7 text-[15px]",
  icon: "size-10",
  iconSm: "size-8",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "focus-ring inline-flex select-none items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
