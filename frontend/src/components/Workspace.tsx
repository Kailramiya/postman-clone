"use client";

import { useEffect } from "react";
import { useStore } from "@/store/useStore";
import { TopBar } from "./TopBar";
import { Sidebar } from "./sidebar/Sidebar";
import { RequestTabsBar } from "./RequestTabsBar";
import { RequestBuilder } from "./builder/RequestBuilder";
import { ResponseViewer } from "./response/ResponseViewer";
import { Resizable } from "./ui/Resizable";
import { Toasts } from "./ui/Toasts";

/** The full Postman-style application shell. */
export function Workspace() {
  const loadAll = useStore((s) => s.loadAll);
  const tabs = useStore((s) => s.tabs);
  const activeTabId = useStore((s) => s.activeTabId);
  const sendActive = useStore((s) => s.sendActive);

  // Bootstrap resources on first mount.
  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Global keyboard shortcut: Ctrl/Cmd+Enter sends the active request.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        sendActive();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sendActive]);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;

  return (
    <div className="flex h-screen flex-col">
      <TopBar />

      <Resizable
        direction="horizontal"
        initial={300}
        min={220}
        max={520}
        className="min-h-0 flex-1"
        first={<Sidebar />}
        second={
          <div className="flex h-full flex-col bg-pm-bg">
            <RequestTabsBar />
            {activeTab ? (
              <Resizable
                direction="vertical"
                initial={360}
                min={160}
                max={640}
                className="min-h-0 flex-1"
                first={<RequestBuilder tab={activeTab} />}
                second={<ResponseViewer tab={activeTab} />}
              />
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-pm-faint">
                Open a request to get started.
              </div>
            )}
          </div>
        }
      />

      <Toasts />
    </div>
  );
}
