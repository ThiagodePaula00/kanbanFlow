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
  boardId?: string;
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
