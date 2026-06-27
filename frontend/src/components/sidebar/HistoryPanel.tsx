"use client";

import { useStore } from "@/store/useStore";
import { api } from "@/lib/api";
import { methodColor, statusColor, timeAgo } from "@/lib/utils";
import { IconTrash } from "@/components/icons";

/** Most-recent-first list of executed requests; click to repopulate builder. */
export function HistoryPanel() {
  const history = useStore((s) => s.history);
  const openFromHistory = useStore((s) => s.openFromHistory);
  const refreshHistory = useStore((s) => s.refreshHistory);
  const toast = useStore((s) => s.toast);

  async function clearAll() {
    if (!confirm("Clear all history?")) return;
    await api.history.clear();
    await refreshHistory();
    toast("History cleared", "info");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-medium text-pm-muted">{history.length} requests</span>
        <button
          className="pm-btn-ghost px-2 py-1 text-xs disabled:opacity-40"
          onClick={clearAll}
          disabled={history.length === 0}
        >
          <IconTrash className="text-sm" /> Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pb-4">
        {history.length === 0 && (
          <p className="px-4 py-6 text-center text-xs text-pm-faint">
            No history yet. Send a request to see it here.
          </p>
        )}
        {history.map((h) => (
          <button
            key={h.id}
            onClick={() => openFromHistory(h)}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-pm-hover"
          >
            <span className={`w-10 shrink-0 text-[10px] font-bold ${methodColor(h.method)}`}>
              {h.method}
            </span>
            <span className="flex-1 truncate text-pm-muted">{h.url}</span>
            <span className={`text-[11px] ${statusColor(h.status_code)}`}>{h.status_code ?? "—"}</span>
            <span className="w-12 shrink-0 text-right text-[10px] text-pm-faint">
              {timeAgo(h.created_at)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
