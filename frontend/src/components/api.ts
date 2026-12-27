export type Status = "TODO" | "IN_PROGRESS" | "DONE";
export type Task = { id: string; title: string; description: string | null; status: Status; dueDate: string | null };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}`, { method, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 204) return undefined as T;
  const json = await res.json();
  if (!json.success) throw new ApiError(res.status, json.error.message);
  return json.data;
}
