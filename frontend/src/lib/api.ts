/**
 * Typed API client for the FastAPI backend.
 *
 * One thin `request()` helper handles JSON encoding, error surfacing, and
 * empty (204) responses; everything else is a small named function so call
 * sites read declaratively (`api.collections.list()`).
 */
import type {
  ApiRequest,
  Collection,
  Environment,
  HistoryEntry,
  RunResponse,
} from "./types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      detail = (await res.json()).detail ?? detail;
    } catch {
      /* response had no JSON body */
    }
    throw new Error(`${res.status}: ${detail}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  collections: {
    list: () => request<Collection[]>("/api/collections"),
    create: (body: { name: string; description?: string }) =>
      request<Collection>("/api/collections", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: number, body: { name?: string; description?: string }) =>
      request<Collection>(`/api/collections/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    remove: (id: number) =>
      request<void>(`/api/collections/${id}`, { method: "DELETE" }),
  },

  requests: {
    create: (body: ApiRequest & { collection_id: number }) =>
      request<ApiRequest>("/api/requests", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: number, body: Partial<ApiRequest>) =>
      request<ApiRequest>(`/api/requests/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    remove: (id: number) =>
      request<void>(`/api/requests/${id}`, { method: "DELETE" }),
  },

  environments: {
    list: () => request<Environment[]>("/api/environments"),
    create: (body: { name: string; variables: { key: string; value: string; enabled: boolean }[] }) =>
      request<Environment>("/api/environments", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (
      id: number,
      body: { name?: string; variables?: { key: string; value: string; enabled: boolean }[] },
    ) =>
      request<Environment>(`/api/environments/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    remove: (id: number) =>
      request<void>(`/api/environments/${id}`, { method: "DELETE" }),
  },

  history: {
    list: () => request<HistoryEntry[]>("/api/history"),
    remove: (id: number) =>
      request<void>(`/api/history/${id}`, { method: "DELETE" }),
    clear: () => request<void>("/api/history", { method: "DELETE" }),
  },

  run: (body: Record<string, unknown>) =>
    request<RunResponse>("/api/run", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  porting: {
    export: (collectionId: number) =>
      request<Record<string, unknown>>(`/api/porting/export/${collectionId}`),
    import: (collection: Record<string, unknown>) =>
      request<{ id: number; name: string; imported: number }>(
        "/api/porting/import",
        { method: "POST", body: JSON.stringify({ collection }) },
      ),
  },
};
