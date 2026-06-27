/**
 * Global application state (Zustand).
 *
 * Holds the persisted resources (collections, environments, history), the set
 * of open request tabs, the active environment, and a small toast queue.
 * Components subscribe to slices of this store; all mutations go through the
 * actions defined here so behavior stays in one place.
 */
"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import {
  ApiRequest,
  blankRequest,
  Collection,
  Environment,
  HistoryEntry,
  HttpMethod,
  RunResponse,
} from "@/lib/types";

export interface Tab {
  id: string;
  request: ApiRequest;
  /** Set when this tab is backed by a saved request in a collection. */
  savedRequestId?: number;
  response: RunResponse | null;
  loading: boolean;
  dirty: boolean;
}

export interface Toast {
  id: string;
  message: string;
  kind: "success" | "error" | "info";
}

interface State {
  collections: Collection[];
  environments: Environment[];
  history: HistoryEntry[];
  activeEnvId: number | null;

  tabs: Tab[];
  activeTabId: string | null;

  toasts: Toast[];

  // bootstrap
  loadAll: () => Promise<void>;

  // tab management
  newTab: () => void;
  openSavedRequest: (req: ApiRequest) => void;
  openFromHistory: (entry: HistoryEntry) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  patchRequest: (id: string, patch: Partial<ApiRequest>) => void;

  // actions
  sendActive: () => Promise<void>;
  saveRequestToCollection: (tabId: string, collectionId: number, name: string) => Promise<void>;

  // resources
  refreshCollections: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  refreshEnvironments: () => Promise<void>;
  setActiveEnv: (id: number | null) => void;

  // toasts
  toast: (message: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
}

let counter = 0;
const uid = (prefix: string) => `${prefix}-${++counter}-${performance.now().toString(36)}`;

function makeTab(request: ApiRequest, savedRequestId?: number): Tab {
  return { id: uid("tab"), request, savedRequestId, response: null, loading: false, dirty: false };
}

export const useStore = create<State>((set, get) => ({
  collections: [],
  environments: [],
  history: [],
  activeEnvId: null,
  tabs: [],
  activeTabId: null,
  toasts: [],

  loadAll: async () => {
    try {
      const [collections, environments, history] = await Promise.all([
        api.collections.list(),
        api.environments.list(),
        api.history.list(),
      ]);
      set({
        collections,
        environments,
        history,
        activeEnvId: get().activeEnvId ?? environments[0]?.id ?? null,
      });
      if (get().tabs.length === 0) get().newTab();
    } catch (err) {
      get().toast(`Failed to reach backend: ${(err as Error).message}`, "error");
      if (get().tabs.length === 0) get().newTab();
    }
  },

  newTab: () => {
    const tab = makeTab(blankRequest());
    set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
  },

  openSavedRequest: (req) => {
    // Focus an already-open tab for this saved request instead of duplicating.
    const existing = get().tabs.find((t) => t.savedRequestId === req.id);
    if (existing) {
      set({ activeTabId: existing.id });
      return;
    }
    const tab = makeTab(structuredClone(req), req.id);
    set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
  },

  openFromHistory: (entry) => {
    const snap = entry.request_snapshot as Partial<ApiRequest>;
    const req: ApiRequest = {
      ...blankRequest(),
      ...snap,
      name: snap.url ? `${entry.method} ${shortUrl(entry.url)}` : "History Request",
      method: (entry.method as HttpMethod) ?? "GET",
      url: (snap.url as string) ?? entry.url,
    };
    const tab = makeTab(req);
    set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
  },

  closeTab: (id) => {
    set((s) => {
      const tabs = s.tabs.filter((t) => t.id !== id);
      let activeTabId = s.activeTabId;
      if (activeTabId === id) {
        activeTabId = tabs[tabs.length - 1]?.id ?? null;
      }
      return { tabs, activeTabId };
    });
    if (get().tabs.length === 0) get().newTab();
  },

  setActiveTab: (id) => set({ activeTabId: id }),

  patchRequest: (id, patch) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id ? { ...t, request: { ...t.request, ...patch }, dirty: true } : t,
      ),
    })),

  sendActive: async () => {
    const { activeTabId, tabs, activeEnvId } = get();
    const tab = tabs.find((t) => t.id === activeTabId);
    if (!tab) return;
    if (!tab.request.url.trim()) {
      get().toast("Enter a request URL", "error");
      return;
    }

    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === tab.id ? { ...t, loading: true, response: null } : t)),
    }));

    try {
      const response = await api.run({
        method: tab.request.method,
        url: tab.request.url,
        query_params: tab.request.query_params,
        headers: tab.request.headers,
        body_type: tab.request.body_type,
        body_raw: tab.request.body_raw,
        body_form: tab.request.body_form,
        auth: tab.request.auth,
        environment_id: activeEnvId,
      });
      set((s) => ({
        tabs: s.tabs.map((t) => (t.id === tab.id ? { ...t, loading: false, response } : t)),
      }));
      if (!response.ok) get().toast(response.error ?? "Request failed", "error");
      get().refreshHistory();
    } catch (err) {
      set((s) => ({
        tabs: s.tabs.map((t) => (t.id === tab.id ? { ...t, loading: false } : t)),
      }));
      get().toast(`Send failed: ${(err as Error).message}`, "error");
    }
  },

  saveRequestToCollection: async (tabId, collectionId, name) => {
    const tab = get().tabs.find((t) => t.id === tabId);
    if (!tab) return;
    const payload = { ...tab.request, name, collection_id: collectionId };
    try {
      let saved: ApiRequest;
      if (tab.savedRequestId) {
        saved = await api.requests.update(tab.savedRequestId, payload);
      } else {
        saved = await api.requests.create(payload as ApiRequest & { collection_id: number });
      }
      set((s) => ({
        tabs: s.tabs.map((t) =>
          t.id === tabId
            ? { ...t, savedRequestId: saved.id, dirty: false, request: { ...t.request, name } }
            : t,
        ),
      }));
      await get().refreshCollections();
      get().toast(`Saved "${name}"`, "success");
    } catch (err) {
      get().toast(`Save failed: ${(err as Error).message}`, "error");
    }
  },

  refreshCollections: async () => set({ collections: await api.collections.list() }),
  refreshHistory: async () => set({ history: await api.history.list() }),
  refreshEnvironments: async () => set({ environments: await api.environments.list() }),

  setActiveEnv: (id) => set({ activeEnvId: id }),

  toast: (message, kind = "info") => {
    const t: Toast = { id: uid("toast"), message, kind };
    set((s) => ({ toasts: [...s.toasts, t] }));
    setTimeout(() => get().dismissToast(t.id), 3800);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

function shortUrl(url: string): string {
  try {
    const u = new URL(url.startsWith("http") ? url : `http://${url}`);
    return u.pathname.length > 1 ? u.pathname : u.hostname;
  } catch {
    return url;
  }
}
