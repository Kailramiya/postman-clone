"use client";

import { useStore } from "@/store/useStore";
import { methodColor } from "@/lib/utils";
import { IconClose, IconPlus } from "@/components/icons";

/** The strip of open request tabs above the builder. */
export function RequestTabsBar() {
  const tabs = useStore((s) => s.tabs);
  const activeTabId = useStore((s) => s.activeTabId);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const closeTab = useStore((s) => s.closeTab);
  const newTab = useStore((s) => s.newTab);

  return (
    <div className="flex items-stretch border-b border-pm-border bg-pm-panel">
      <div className="flex flex-1 overflow-x-auto">
        {tabs.map((t) => (
          <div
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`group flex max-w-[200px] cursor-pointer items-center gap-2 border-r border-pm-border px-3 py-2 ${
              t.id === activeTabId ? "bg-pm-bg" : "bg-pm-panel hover:bg-pm-hover"
            }`}
          >
            <span className={`text-[10px] font-bold ${methodColor(t.request.method)}`}>
              {t.request.method}
            </span>
            <span className="flex-1 truncate text-xs text-pm-text">
              {t.request.name || "Untitled"}
            </span>
            {t.dirty && <span className="h-1.5 w-1.5 rounded-full bg-orange" />}
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(t.id);
              }}
              className="text-pm-faint opacity-0 hover:text-pm-text group-hover:opacity-100"
              aria-label="Close tab"
            >
              <IconClose className="text-sm" />
            </button>
          </div>
        ))}
        <button
          onClick={newTab}
          className="flex items-center px-3 text-pm-muted hover:text-pm-text"
          aria-label="New tab"
        >
          <IconPlus className="text-base" />
        </button>
      </div>
    </div>
  );
}
