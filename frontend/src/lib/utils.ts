import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from "date-fns";
import type { TaskPriority } from "@/src/lib/api";

export const cn = (...args: Array<string | false | null | undefined>) =>
  args.filter(Boolean).join(" ");

export const PRIORITIES: Array<{
  value: TaskPriority;
  label: string;
  color: string;
}> = [
  { value: "Low", label: "Low", color: "#38bdf8" },
  { value: "Medium", label: "Medium", color: "#fbbf24" },
  { value: "High", label: "High", color: "#fb923c" },
  { value: "Urgent", label: "Urgent", color: "#fb7185" },
];

export const priorityMeta = (value?: string) =>
  PRIORITIES.find((priority) => priority.value === value) ?? PRIORITIES[1];

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("") || "?";

/** Earthy palette with a single plum note; green stays the dominant accent. */
export const colorFromId = (id = "") => {
  const palette = ["#2f8159", "#09925e", "#57a47b", "#6f9b54", "#5f7da6", "#8b76b8"];
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = id.charCodeAt(index) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
};

export const relativeTime = (date?: string) => {
  if (!date) return "";
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return "";
  }
};

export const formatDueDate = (date?: string) => {
  if (!date) return null;
  const value = new Date(`${date}T12:00:00`);
  if (Number.isNaN(value.getTime())) return null;
  if (isToday(value)) return { label: "Today", overdue: false };
  if (isTomorrow(value)) return { label: "Tomorrow", overdue: false };
  return { label: format(value, "MMM d"), overdue: isPast(value) };
};
