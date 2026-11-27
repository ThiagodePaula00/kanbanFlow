"use client";

import type { LucideIcon } from "lucide-react";
import { DrawIcon } from "@/src/components/Effects/DrawIcon";

type FeatureCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  accent?: "green" | "plum";
};

export function FeatureCard({
  icon: Icon,
  title,
  description,
  accent = "green",
}: FeatureCardProps) {
  return (
    <article className="group rounded-3xl border border-white/10 bg-asphalt p-6 transition hover:-translate-y-1 hover:border-emerald-700/60">
      <span
        className={`grid size-11 place-items-center rounded-2xl transition ${
          accent === "plum"
            ? "bg-plum-soft text-plum-bright group-hover:bg-plum/20"
            : "bg-emerald-900/50 text-matcha group-hover:bg-emerald-900"
        }`}
      >
        <DrawIcon
          icon={Icon}
          className="size-5.25"
          baseClassName={accent === "plum" ? "text-plum/50" : "text-emerald-300/40"}
          traceColor={accent === "plum" ? "#b4a2dd" : "#34d399"}
        />
      </span>
      <h3 className="mt-5 text-base font-semibold tracking-tight text-white">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-grey-light/75">{description}</p>
    </article>
  );
}
