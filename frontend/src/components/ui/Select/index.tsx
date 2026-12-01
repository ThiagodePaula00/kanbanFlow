"use client";

import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/src/lib/utils";

const labelClass = "block text-xs font-medium tracking-tight text-zinc-400";
const fieldClass =
  "flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-900/60";
const panelClass =
  "fixed z-[60] overflow-y-auto rounded-xl border border-white/10 bg-zinc-900 p-1 shadow-2xl shadow-black/50";

type OptionItem = { value: string; label: ReactNode; key: string };

/** Reads `<option value="…">label</option>` children so callers keep the native API. */
const optionsFrom = (children: ReactNode): OptionItem[] => {
  const items: OptionItem[] = [];
  Children.forEach(children, (child, index) => {
    if (!isValidElement(child)) return;
    const props = child.props as {
      value?: string | number;
      children?: ReactNode;
    };
    // Like a native option, an omitted value falls back to its text.
    const fallback =
      typeof props.children === "string" ? props.children : "";
    items.push({
      value: props.value === undefined ? fallback : String(props.value),
      label: props.children,
      key: String(index),
    });
  });
  return items;
};

/**
 * Positions the panel against the trigger. It is portaled to the body because
 * the toolbar and the modals scroll, which would otherwise clip the panel or
 * turn it into scrollable content.
 */
const usePanelPosition = (
  triggerRef: RefObject<HTMLButtonElement | null>,
  open: boolean,
) => {
  const [style, setStyle] = useState<CSSProperties | null>(null);

  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(96, Math.min(224, openUp ? spaceAbove : spaceBelow));

    setStyle({
      top: openUp ? Math.max(gap, rect.top - gap - maxHeight) : rect.bottom + gap,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  }, [triggerRef]);

  // The first measurement happens in the click handler; this only keeps the
  // panel aligned while the viewport or a scroll container moves.
  useEffect(() => {
    if (!open) return;
    const onViewportChange = () => measure();
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, measure]);

  return { style, measure };
};

/** Closes on outside click (trigger or portaled panel) and on Escape. */
const useDismiss = (
  open: boolean,
  close: () => void,
  triggerRef: RefObject<HTMLDivElement | null>,
  panelRef: RefObject<HTMLDivElement | null>,
) => {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close, triggerRef, panelRef]);
};

function OptionsPanel({
  items,
  value,
  onSelect,
  style,
  panelRef,
}: {
  items: OptionItem[];
  value: string;
  onSelect: (value: string) => void;
  style: CSSProperties;
  panelRef: RefObject<HTMLDivElement | null>;
}) {
  return createPortal(
    <div ref={panelRef} role="listbox" style={style} className={panelClass}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.key}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelect(item.value)}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition",
              selected
                ? "bg-emerald-950/70 font-semibold text-emerald-200"
                : "text-zinc-300 hover:bg-white/5 hover:text-white",
            )}
          >
            <span className="truncate">{item.label}</span>
            {selected && (
              <Check size={13} className="shrink-0 text-emerald-300" />
            )}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}

type SelectProps = {
  label?: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  id?: string;
};

/** Form field dropdown in the project's dark/emerald theme. */
export function Select({
  label,
  value,
  onChange,
  children,
  className,
  disabled,
  id,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const triggerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDismiss(open, close, triggerRef, panelRef);
  const { style, measure } = usePanelPosition(buttonRef, open);
  const items = optionsFrom(children);
  const currentValue = String(value ?? "");
  const current = items.find((item) => item.value === currentValue);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    measure();
    setOpen(true);
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
      )}
      <div ref={triggerRef} className="relative">
        <button
          id={id}
          ref={buttonRef}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={toggle}
          className={cn(
            fieldClass,
            "cursor-pointer text-left disabled:cursor-not-allowed disabled:opacity-60",
            className,
          )}
        >
          <span className={cn("truncate", !current && "text-zinc-600")}>
            {current?.label ?? "Select…"}
          </span>
          <ChevronDown
            size={16}
            className={cn(
              "shrink-0 text-zinc-500 transition",
              open && "rotate-180 text-zinc-300",
            )}
          />
        </button>
      </div>
      {open && style && (
        <OptionsPanel
          items={items}
          value={currentValue}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
          style={style}
          panelRef={panelRef}
        />
      )}
    </div>
  );
}

type FilterSelectProps = {
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
  /** Drops the field chrome when the control sits inside its own container. */
  bare?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
};

/** Compact toolbar filter dropdown. */
export function FilterSelect({
  value,
  onChange,
  children,
  className,
  bare = false,
  disabled,
  ariaLabel,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const triggerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDismiss(open, close, triggerRef, panelRef);
  const { style, measure } = usePanelPosition(buttonRef, open);
  const items = optionsFrom(children);
  const currentValue = String(value ?? "");

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    measure();
    setOpen(true);
  };

  return (
    <div ref={triggerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggle}
        className={cn(
          "flex h-9 cursor-pointer items-center gap-1.5 rounded-lg text-xs font-medium text-zinc-200 outline-none transition disabled:cursor-not-allowed disabled:opacity-60",
          bare
            ? "px-0"
            : "border border-white/10 bg-zinc-900/70 pl-3 pr-2 hover:border-white/20 focus:border-emerald-600",
          className,
        )}
      >
        <span className="truncate">
          {items.find((item) => item.value === currentValue)?.label ??
            "Select…"}
        </span>
        <ChevronDown
          size={13}
          className={cn(
            "shrink-0 text-zinc-500 transition",
            open && "rotate-180 text-zinc-300",
          )}
        />
      </button>
      {open && style && (
        <OptionsPanel
          items={items}
          value={currentValue}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
          style={{ ...style, width: Math.max(style.width as number, 144) }}
          panelRef={panelRef}
        />
      )}
    </div>
  );
}
