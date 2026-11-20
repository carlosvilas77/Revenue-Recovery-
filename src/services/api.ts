import type { Activity, Lead, Proposal, Rules, Store, Task } from "../types";
import { initial } from "../mocks/data";
export const isMock = import.meta.env.VITE_USE_MOCKS !== "false";
const base = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
const key = "revenue-recovery-demo-v1";
function read(): Store {
  try {
    return (
      (JSON.parse(localStorage.getItem(key) || "null") as Store) ||
      structuredClone(initial)
    );
  } catch {
    return structuredClone(initial);
  }
}
function write(s: Store) {
  localStorage.setItem(key, JSON.stringify(s));
}
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!response.ok) {
    let message = `Erro ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string };
      message = body.message || message;
    } catch {}
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
const json = (method: string, data: unknown): RequestInit => ({
  method,
  body: JSON.stringify(data),
});
export const api = {
  login: async (email: string, password: string) =>
    isMock
      ? { name: "Ana Carolina", email }
      : request<{ name: string; email: string }>(
          "/auth/login",
          json("POST", { email, password }),
        ),
  me: async () =>
    isMock
      ? { name: "Ana Carolina", email: "ana@empresa.com.br" }
      : request<{ name: string; email: string }>("/auth/me"),
  logout: async () => {
    if (!isMock) await request("/auth/logout", { method: "POST" });
  },
  load: async (): Promise<Store> => {
    if (isMock) return read();
    const [leads, tasks, proposals, rules] = await Promise.all([
      request<Lead[]>("/leads"),
      request<Task[]>("/tasks"),
      request<Proposal[]>("/proposals"),
      request<Rules>("/settings/recovery-rules"),
    ]);
    return { leads, tasks, proposals, rules, activities: [] };
  },
  lead: async (lead: Lead, existing: boolean) => {
    if (isMock) {
      const s = read();
      s.leads = existing
        ? s.leads.map((x) => (x.id === lead.id ? lead : x))
        : [lead, ...s.leads];
      write(s);
    } else
      await request(
        existing ? `/leads/${lead.id}` : "/leads",
        json(existing ? "PATCH" : "POST", lead),
      );
  },
  task: async (task: Task, existing: boolean) => {
    if (isMock) {
      const s = read();
      s.tasks = existing
        ? s.tasks.map((x) => (x.id === task.id ? task : x))
        : [task, ...s.tasks];
      write(s);
    } else
      await request(
        existing ? `/tasks/${task.id}` : "/tasks",
        json(existing ? "PATCH" : "POST", task),
      );
  },
  proposal: async (p: Proposal, existing: boolean) => {
    if (isMock) {
      const s = read();
      s.proposals = existing
        ? s.proposals.map((x) => (x.id === p.id ? p : x))
        : [p, ...s.proposals];
      write(s);
    } else
      await request(
        existing ? `/proposals/${p.id}` : `/leads/${p.leadId}/proposals`,
        json(existing ? "PATCH" : "POST", p),
      );
  },
  activity: async (a: Activity) => {
    if (isMock) {
      const s = read();
      s.activities = [a, ...s.activities];
      write(s);
    } else await request(`/leads/${a.leadId}/activities`, json("POST", a));
  },
  activities: async (id: string) =>
    isMock
      ? read().activities.filter((a) => a.leadId === id)
      : request<Activity[]>(`/leads/${id}/activities`),
  rules: async (r: Rules) => {
    if (isMock) {
      const s = read();
      s.rules = r;
      write(s);
    } else await request("/settings/recovery-rules", json("PUT", r));
  },
  import: async (file: File) => {
    if (!isMock) {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch(`${base}/leads/import`, {
        method: "POST",
        credentials: "include",
        body: data,
      });
      if (!res.ok) throw new Error("Falha ao importar CSV");
      return;
    }
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    const headers =
      lines
        .shift()
        ?.split(",")
        .map((x) => x.trim().toLowerCase()) || [];
    if (!headers.includes("nome"))
      throw new Error("O CSV precisa conter a coluna nome.");
    const s = read();
    for (const line of lines) {
      const fields = line.split(",");
      const get = (name: string) => fields[headers.indexOf(name)]?.trim() || "";
      if (get("nome"))
        s.leads.unshift({
          id: crypto.randomUUID(),
          name: get("nome"),
          company: get("empresa"),
          phone: get("telefone"),
          email: get("email"),
          source: "csv",
          stage: "new",
          value: Number(get("valor")) || 0,
          owner: get("responsavel") || "Não atribuído",
          lastActivity: new Date().toISOString().slice(0, 10),
          priority: "medium",
          interest: "",
          description: "",
        });
    }
    write(s);
  },
};
