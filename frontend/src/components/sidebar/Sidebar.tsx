"use client";

import { useState } from "react";
import { CollectionsPanel } from "./CollectionsPanel";
import { HistoryPanel } from "./HistoryPanel";
import { IconCollection, IconHistory } from "@/components/icons";

type Tab = "collections" | "history";

/** Left sidebar with the Collections / History tab switch (Postman shell). */
export function Sidebar() {
  const [tab, setTab] = useState<Tab>("collections");

  const tabs: { id: Tab; label: string; icon: typeof IconCollection }[] = [
    { id: "collections", label: "Collections", icon: IconCollection },
    { id: "history", label: "History", icon: IconHistory },
  ];

  return (
    <div className="flex h-full flex-col bg-pm-panel">
      <div className="flex border-b border-pm-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? "border-b-2 border-orange text-pm-text"
                : "border-b-2 border-transparent text-pm-muted hover:text-pm-text"
            }`}
          >
            <t.icon className="text-sm" />
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        {tab === "collections" ? <CollectionsPanel /> : <HistoryPanel />}
      </div>
    </div>
  );
}
