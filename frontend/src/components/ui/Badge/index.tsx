import { cn, priorityMeta } from "@/src/lib/utils";

export function PriorityBadge({
  priority,
  className,
}: {
  priority?: string;
  className?: string;
}) {
  const meta = priorityMeta(priority);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight",
        className,
      )}
      style={{ color: meta.color, backgroundColor: `${meta.color}18` }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export function PriorityTag({
  priority,
  className,
}: {
  priority?: string;
  className?: string;
}) {
  const meta = priorityMeta(priority);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]",
        className,
      )}
      style={{ color: meta.color, backgroundColor: `${meta.color}14` }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium tracking-tight text-zinc-300",
        className,
      )}
    >
      {children}
    </span>
  );
}
