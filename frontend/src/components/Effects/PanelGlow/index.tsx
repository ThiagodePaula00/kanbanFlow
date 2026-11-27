"use client";

import { motion } from "framer-motion";

type PanelGlowProps = {
  /** `hero` is the large landing/auth treatment; `soft` is a quieter CTA wash. */
  intensity?: "hero" | "soft";
  className?: string;
};

/**
 * Ambient depth for large brand panels.
 *
 * The Template used layered blurred waves; kanbanFlow keeps the same motion
 * language with flat colour fields. Green stays dominant and plum appears only
 * as a small supporting accent — no purple/blue "AI" gradients.
 */
export function PanelGlow({ intensity = "hero", className = "" }: PanelGlowProps) {
  const big = intensity === "hero";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <motion.span
        className={`absolute left-[-16%] top-[4%] rounded-full bg-emerald-400/20 blur-3xl ${
          big ? "h-64 w-[68%]" : "h-44 w-[55%]"
        }`}
        animate={{ x: ["-6%", "16%", "-6%"], y: [0, 26, 0], rotate: [-8, 8, -8] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        className={`absolute right-[-14%] top-[30%] rounded-full bg-emerald-300/15 blur-3xl ${
          big ? "h-72 w-[66%]" : "h-48 w-[52%]"
        }`}
        animate={{ x: ["8%", "-14%", "8%"], y: [0, -22, 0], rotate: [8, -8, 8] }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        className={`absolute bottom-[-12%] left-[22%] rounded-full bg-emerald-200/10 blur-3xl ${
          big ? "h-56 w-[50%]" : "h-36 w-[42%]"
        }`}
        animate={{ x: ["-8%", "12%", "-8%"], y: [0, 16, 0], scale: [1, 1.16, 1] }}
        transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Complementary plum accent — kept small on purpose. */}
      <motion.span
        className={`absolute right-[8%] top-[8%] rounded-full bg-plum/10 blur-3xl ${
          big ? "h-40 w-[30%]" : "h-28 w-[24%]"
        }`}
        animate={{ x: [0, -18, 0], y: [0, 18, 0], scale: [1, 1.12, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}
