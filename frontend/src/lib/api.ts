const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
const TOKEN_KEY = "kanbanflow_token";

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message)
      ? body.message.join(", ")
      : (body?.message ?? body?.error ?? response.statusText);
    throw new Error(message || "Request failed");
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const json = (method: string, data?: unknown): RequestInit => ({
  method,
  ...(data === undefined ? {} : { body: JSON.stringify(data) }),
});

export const authApi = {
  login: (data: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/auth/login", json("POST", data)),
  register: (data: { name: string; email: string; password: string }) =>
    request<{ user: User; token: string }>(
      "/auth/register",
      json("POST", data),
    ),
  me: () => request<User>("/auth/me"),
};

export const boardApi = {
  list: () => request<Board[]>("/boards"),
  get: (id: string) => request<BoardDetail>(`/boards/${id}`),
  create: (data: { title: string; description?: string; color?: string }) =>
    request<Board>("/boards", json("POST", data)),
  update: (id: string, data: Partial<Board>) =>
    request<Board>(`/boards/${id}`, json("PATCH", data)),
  remove: (id: string) => request<void>(`/boards/${id}`, json("DELETE")),
  activity: (id: string) => request<ActivityLog[]>(`/boards/${id}/activity`),
};

export const columnApi = {
  create: (boardId: string, data: { title: string; color?: string }) =>
    request<ColumnDto>(`/boards/${boardId}/columns`, json("POST", data)),
  update: (
    boardId: string,
    columnId: string,
    data: { title?: string; position?: number; color?: string },
  ) =>
    request<ColumnDto>(
      `/boards/${boardId}/columns/${columnId}`,
      json("PATCH", data),
    ),
  remove: (boardId: string, columnId: string) =>
    request<void>(
      `/boards/${boardId}/columns/${columnId}`,
      json("DELETE"),
    ),
};

export const taskApi = {
  list: (boardId: string) => request<Task[]>(`/boards/${boardId}/tasks`),
  create: (boardId: string, data: Partial<Task>) =>
    request<Task>(`/boards/${boardId}/tasks`, json("POST", data)),
  update: (boardId: string, taskId: string | number, data: Partial<Task>) =>
    request<Task>(`/boards/${boardId}/tasks/${taskId}`, json("PATCH", data)),
  move: (
    boardId: string,
    taskId: string | number,
    data: { column?: string; columnId?: string; position?: number },
  ) =>
    request<Task>(
      `/boards/${boardId}/tasks/${taskId}/move`,
      json("PATCH", data),
    ),
  remove: (boardId: string, taskId: string | number) =>
    request<void>(`/boards/${boardId}/tasks/${taskId}`, json("DELETE")),
};

export const aiApi = {
  generateTasks: (
    boardId: string,
    data: { goal: string; count?: number; columnId?: string; column?: string },
  ) =>
    request<AiTasksResponse>(
      `/boards/${boardId}/ai/generate-tasks`,
      json("POST", data),
    ),
  breakdown: (
    boardId: string,
    data: {
      taskId?: string;
      title?: string;
      description?: string;
      count?: number;
    },
  ) =>
    request<AiTasksResponse>(
      `/boards/${boardId}/ai/breakdown`,
      json("POST", data),
    ),
  summary: (boardId: string) =>
    request<AiSummaryResponse>(
      `/boards/${boardId}/ai/summary`,
      json("POST"),
    ),
};

export const invitationsApi = {
  list: () => request<Invitation[]>("/invitations"),
  create: (
    boardId: string,
    data: { email: string; role?: "member" | "admin" },
  ) =>
    request<Invitation>(
      `/boards/${boardId}/invitations`,
      json("POST", data),
    ),
  accept: (id: string) =>
    request<Invitation>(`/invitations/${id}/accept`, json("POST")),
  decline: (id: string) =>
    request<Invitation>(`/invitations/${id}/decline`, json("POST")),
};

export const usersApi = {
  search: (q: string) =>
    request<User[]>(`/users/search?q=${encodeURIComponent(q)}`),
  /** Requires the current password: the API re-authenticates before deleting. */
  deleteAccount: (password: string) =>
    request<void>("/users/me", json("DELETE", { password })),
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  initials?: string;
};
export type Board = {
  id: string;
  title: string;
  description?: string | null;
  color?: string | null;
  ownerId?: string;
  taskCount?: number;
  memberCount?: number;
  isOwner?: boolean;
  createdAt?: string;
  updatedAt?: string;
};
export type TaskPriority = "High" | "Medium" | "Low" | "Urgent";
export type Task = {
  id: number | string;
  boardId?: string;
  columnId?: string;
  title: string;
  description?: string | null;
  tag?: "Product" | "Marketing" | "Engineering" | "Design";
  priority: TaskPriority;
  owner: string;
  initials: string;
  due: string;
  column: string;
  assigneeId?: string | null;
  position?: number;
};
export type ColumnDto = {
  id: string;
  title: string;
  name: string;
  position: number;
  color: string;
};
export type MemberDto = {
  id: string;
  userId?: string;
  name: string;
  email: string;
  initials: string;
  role: string;
};
export type ActivityLog = {
  id: string;
  boardId?: string;
  message: string;
  at: string;
  action?: string;
  user?: {
    id: string;
    name: string;
    email?: string;
    initials?: string;
    avatar?: string | null;
  } | null;
};
export type BoardDetail = {
  board: Board;
  tasks: Task[];
  columns: ColumnDto[];
  members: MemberDto[];
  activity?: ActivityLog[];
};
export type AiSuggestion = {
  title: string;
  description?: string;
  priority: TaskPriority;
};
export type AiTasksResponse = {
  source: "gemini" | "local";
  tasks: AiSuggestion[];
  column?: ColumnDto;
};
export type Invitation = {
  id: string;
  boardId: string;
  boardTitle: string;
  boardColor?: string | null;
  role: "owner" | "admin" | "member";
  status: "pending" | "accepted" | "declined";
  createdAt: string;
  inviter?: {
    id: string;
    name: string;
    email?: string;
    initials?: string;
    avatar?: string | null;
  } | null;
};
export type AiSummaryResponse = {
  source: "gemini" | "local";
  headline: string;
  completed: string[];
  inProgress: string[];
  risks: string[];
  recommendations: string[];
  progress: number;
  stats?: { total: number; progress: number };
};
