import type { Task } from "@/src/lib/api";

export type { Task };

export type BoardColumn = {
  id: string;
  name: string;
  color: string;
  position?: number;
};

export type BoardMember = {
  id: string;
  name: string;
  email: string;
  initials: string;
  role?: string;
};

export type ActivityEntry = {
  id: string;
  message: string;
  at: string;
  user?: {
    id?: string;
    name: string;
    initials?: string;
    avatar?: string | null;
  } | null;
};

export const boardColumns: BoardColumn[] = [
  { id: "todo", name: "To do", color: "bg-zinc-400", position: 1000 },
  { id: "progress", name: "In progress", color: "bg-amber-400", position: 2000 },
  { id: "done", name: "Done", color: "bg-emerald-400", position: 3000 },
];

export const boardMembers: BoardMember[] = [
  { id: "am", name: "Alex Morgan", email: "alex@kanbanflow.app", initials: "AM" },
  { id: "jl", name: "Jamie Lee", email: "jamie@kanbanflow.app", initials: "JL" },
  { id: "sk", name: "Sam Kim", email: "sam@kanbanflow.app", initials: "SK" },
  { id: "tr", name: "Taylor Reed", email: "taylor@kanbanflow.app", initials: "TR" },
];

export const initialTasks: Task[] = [
  {
    id: 1,
    title: "Map out the onboarding journey",
    description: "Document the current steps and mark the friction points.",
    tag: "Product",
    priority: "High",
    owner: "Alex Morgan",
    initials: "AM",
    due: "2026-05-21",
    column: "To do",
    position: 1,
  },
  {
    id: 2,
    title: "Write launch announcement",
    tag: "Marketing",
    priority: "Medium",
    owner: "Jamie Lee",
    initials: "JL",
    due: "2026-05-22",
    column: "To do",
    position: 2,
  },
  {
    id: 3,
    title: "Set up analytics events",
    description: "Track activation, invites, and first task creation.",
    tag: "Engineering",
    priority: "High",
    owner: "Sam Kim",
    initials: "SK",
    due: "2026-05-23",
    column: "To do",
    position: 3,
  },
  {
    id: 4,
    title: "Review homepage copy",
    tag: "Marketing",
    priority: "Low",
    owner: "Jamie Lee",
    initials: "JL",
    due: "2026-05-20",
    column: "In progress",
    position: 4,
  },
  {
    id: 5,
    title: "Design welcome email",
    tag: "Design",
    priority: "Medium",
    owner: "Alex Morgan",
    initials: "AM",
    due: "2026-05-22",
    column: "In progress",
    position: 5,
  },
  {
    id: 6,
    title: "Build invite flow",
    description: "Invite by email with a shareable workspace link.",
    tag: "Engineering",
    priority: "High",
    owner: "Taylor Reed",
    initials: "TR",
    due: "2026-05-26",
    column: "In progress",
    position: 6,
  },
  {
    id: 7,
    title: "Agree on launch metrics",
    tag: "Product",
    priority: "Low",
    owner: "Sam Kim",
    initials: "SK",
    due: "2026-05-19",
    column: "Done",
    position: 7,
  },
  {
    id: 8,
    title: "Create social templates",
    tag: "Design",
    priority: "Medium",
    owner: "Taylor Reed",
    initials: "TR",
    due: "2026-05-18",
    column: "Done",
    position: 8,
  },
];

export const initialActivity: ActivityEntry[] = [
  {
    id: "seed-1",
    message: "Alex Morgan created the board",
    at: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
  },
  {
    id: "seed-2",
    message: "Jamie Lee moved “Review homepage copy” to In progress",
    at: new Date(Date.now() - 1000 * 60 * 26).toISOString(),
  },
  {
    id: "seed-3",
    message: "Sam Cooper completed “Agree on launch metrics”",
    at: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
  },
];
