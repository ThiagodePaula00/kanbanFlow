"use client";

import { useId, useRef } from "react";
import { useInView } from "framer-motion";
import type { LucideIcon } from "lucide-react";

type DrawIconProps = {
  icon: LucideIcon;
  className?: string;
  delay?: number;
  baseClassName?: string;
  traceColor?: string;
};

/**
 * Outline icon with a green stroke that draws itself while in view.
 * Ported from the Template but without its gradient tracer.
 */
export function DrawIcon({
  icon: Icon,
  className = "",
  delay = 0,
  baseClassName = "text-emerald-300/40",
  traceColor = "#34d399",
}: DrawIconProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const id = useId().replace(/:/g, "");

  return (
    <span
      ref={ref}
      className={`relative inline-grid place-items-center ${className}`}
      style={
        {
          "--draw-delay": `${delay}s`,
          "--trace-stroke": traceColor,
        } as React.CSSProperties
      }
      data-trace={id}
    >
      <Icon className={`${className} ${baseClassName}`} />
      <Icon
        className={`icon-draw absolute inset-0 ${className} ${
          inView ? "is-drawing" : ""
        }`}
      />
    </span>
  );
}
