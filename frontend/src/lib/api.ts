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
    const message = body?.message ?? body?.error ?? response.statusText;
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
  create: (data: { title: string; description?: string }) =>
    request<Board>("/boards", json("POST", data)),
  update: (id: string, data: Partial<Board>) =>
    request<Board>(`/boards/${id}`, json("PATCH", data)),
  remove: (id: string) => request<void>(`/boards/${id}`, json("DELETE")),
};

export const taskApi = {
  create: (boardId: string, data: Partial<Task>) =>
    request<Task>(`/boards/${boardId}/tasks`, json("POST", data)),
  update: (boardId: string, taskId: string | number, data: Partial<Task>) =>
    request<Task>(`/boards/${boardId}/tasks/${taskId}`, json("PATCH", data)),
  move: (boardId: string, taskId: string | number, column: string) =>
    request<Task>(
      `/boards/${boardId}/tasks/${taskId}/move`,
      json("PATCH", { column }),
    ),
  remove: (boardId: string, taskId: string | number) =>
    request<void>(`/boards/${boardId}/tasks/${taskId}`, json("DELETE")),
};

export type User = {
  id: string;
  name: string;
  email: string;
  initials?: string;
};
export type Board = { id: string; title: string; description?: string };
export type TaskPriority = "High" | "Medium" | "Low" | "Urgent";
export type Task = {
  id: number | string;
  title: string;
  description?: string | null;
  tag: "Product" | "Marketing" | "Engineering" | "Design";
  priority: TaskPriority;
  owner: string;
  initials: string;
  due: string;
  column: string;
  position?: number;
};
export type BoardDetail = {
  board: Board;
  tasks: Task[];
  columns: { id: string; title: string }[];
};
