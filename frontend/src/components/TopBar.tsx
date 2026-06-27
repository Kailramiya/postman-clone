"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store/useStore";
import { EnvironmentModal } from "./EnvironmentModal";
import { ComingSoonModal } from "./ui/ComingSoonModal";
import { IconChevron, IconEnv, IconLayers, IconSettings } from "@/components/icons";

/** Global top bar: brand, workspace label, environment selector, settings. */
export function TopBar() {
  const environments = useStore((s) => s.environments);
  const activeEnvId = useStore((s) => s.activeEnvId);
  const setActiveEnv = useStore((s) => s.setActiveEnv);

  const [envModal, setEnvModal] = useState(false);
  const [comingSoon, setComingSoon] = useState<string | null>(null);
  const [envOpen, setEnvOpen] = useState(false);
  const envRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (envRef.current && !envRef.current.contains(e.target as Node)) setEnvOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const activeEnv = environments.find((e) => e.id === activeEnvId) ?? null;
  const placeholders = ["Workspaces", "Mock Servers", "Monitors", "API Docs"];

  return (
    <header className="flex h-11 items-center gap-3 border-b border-pm-border bg-pm-panel px-3">
      {/* Brand */}
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded bg-orange text-sm font-black text-black">
          P
        </div>
        <span className="text-sm font-semibold text-pm-text">API Client</span>
      </div>

      {/* Placeholder nav (Coming Soon) */}
      <nav className="ml-2 hidden items-center gap-1 md:flex">
        {placeholders.map((p) => (
          <button
            key={p}
            onClick={() => setComingSoon(p)}
            className="rounded px-2 py-1 text-xs text-pm-muted hover:bg-pm-hover hover:text-pm-text"
          >
            {p}
          </button>
        ))}
      </nav>

      {/* Right cluster: environment selector + settings */}
      <div className="ml-auto flex items-center gap-2">
        <div className="relative" ref={envRef}>
          <button
            onClick={() => setEnvOpen((o) => !o)}
            className="flex items-center gap-2 rounded border border-pm-border bg-pm-input px-3 py-1.5 text-xs hover:border-pm-faint"
          >
            <IconEnv className="text-sm text-pm-muted" />
            <span className={activeEnv ? "text-pm-text" : "text-pm-faint"}>
              {activeEnv?.name ?? "No Environment"}
            </span>
            <IconChevron className={`text-xs text-pm-muted transition-transform ${envOpen ? "rotate-90" : ""}`} />
          </button>
          {envOpen && (
            <div className="absolute right-0 top-full z-30 mt-1 w-56 overflow-hidden rounded border border-pm-divider bg-pm-raised shadow-xl">
              <button
                onClick={() => {
                  setActiveEnv(null);
                  setEnvOpen(false);
                }}
                className={`block w-full px-3 py-2 text-left text-xs hover:bg-pm-hover ${!activeEnv ? "text-orange" : "text-pm-muted"}`}
              >
                No Environment
              </button>
              {environments.map((e) => (
                <button
                  key={e.id}
                  onClick={() => {
                    setActiveEnv(e.id);
                    setEnvOpen(false);
                  }}
                  className={`block w-full px-3 py-2 text-left text-xs hover:bg-pm-hover ${
                    e.id === activeEnvId ? "text-orange" : "text-pm-text"
                  }`}
                >
                  {e.name}
                </button>
              ))}
              <button
                onClick={() => {
                  setEnvModal(true);
                  setEnvOpen(false);
                }}
                className="flex w-full items-center gap-1.5 border-t border-pm-border px-3 py-2 text-left text-xs text-pm-muted hover:bg-pm-hover"
              >
                <IconLayers className="text-sm" /> Manage environments
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => setComingSoon("Settings")}
          className="pm-btn-ghost p-1.5"
          aria-label="Settings"
        >
          <IconSettings className="text-base" />
        </button>

        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-method-put/20 text-xs font-semibold text-method-put">
          U
        </div>
      </div>

      <EnvironmentModal open={envModal} onClose={() => setEnvModal(false)} />
      <ComingSoonModal feature={comingSoon} onClose={() => setComingSoon(null)} />
    </header>
  );
}
