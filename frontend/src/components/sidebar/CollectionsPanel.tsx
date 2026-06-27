"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";
import { api } from "@/lib/api";
import { methodColor } from "@/lib/utils";
import type { Collection } from "@/lib/types";
import {
  IconChevron,
  IconPlus,
  IconTrash,
  IconImport,
  IconSearch,
} from "@/components/icons";
import { Modal } from "@/components/ui/Modal";

/** Collapsible tree of collections → saved requests, with create/import. */
export function CollectionsPanel() {
  const collections = useStore((s) => s.collections);
  const openSavedRequest = useStore((s) => s.openSavedRequest);
  const refreshCollections = useStore((s) => s.refreshCollections);
  const toast = useStore((s) => s.toast);

  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [filter, setFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const toggle = (id: number) => setExpanded((e) => ({ ...e, [id]: !e[id] }));

  async function createCollection() {
    if (!newName.trim()) return;
    await api.collections.create({ name: newName.trim() });
    setNewName("");
    setCreating(false);
    await refreshCollections();
    toast("Collection created", "success");
  }

  async function deleteCollection(c: Collection) {
    if (!confirm(`Delete collection "${c.name}" and all its requests?`)) return;
    await api.collections.remove(c.id);
    await refreshCollections();
    toast("Collection deleted", "info");
  }

  async function onImportFile(file: File) {
    try {
      const json = JSON.parse(await file.text());
      const result = await api.porting.import(json);
      await refreshCollections();
      toast(`Imported "${result.name}" (${result.imported} requests)`, "success");
    } catch (err) {
      toast(`Import failed: ${(err as Error).message}`, "error");
    }
  }

  const filtered = collections.filter((c) =>
    c.name.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-2">
        <button className="pm-btn-ghost px-2 py-1 text-xs" onClick={() => setCreating(true)}>
          <IconPlus className="text-sm" /> New
        </button>
        <label className="pm-btn-ghost cursor-pointer px-2 py-1 text-xs">
          <IconImport className="text-sm" /> Import
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onImportFile(e.target.files[0])}
          />
        </label>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 rounded border border-pm-border bg-pm-input px-2">
          <IconSearch className="text-sm text-pm-faint" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search collections"
            className="w-full bg-transparent py-1.5 text-xs outline-none placeholder:text-pm-faint"
          />
        </div>
      </div>

      {/* Tree */}
      <div className="flex-1 overflow-y-auto pb-4">
        {filtered.length === 0 && (
          <p className="px-4 py-6 text-center text-xs text-pm-faint">
            No collections yet. Create one to save requests.
          </p>
        )}
        {filtered.map((c) => (
          <div key={c.id}>
            <div
              className="group flex cursor-pointer items-center gap-1 px-2 py-1.5 hover:bg-pm-hover"
              onClick={() => toggle(c.id)}
            >
              <IconChevron
                className={`text-sm text-pm-muted transition-transform ${expanded[c.id] ? "rotate-90" : ""}`}
              />
              <span className="flex-1 truncate font-medium text-pm-text">{c.name}</span>
              <span className="text-[11px] text-pm-faint">{c.requests.length}</span>
              <button
                className="text-pm-faint opacity-0 hover:text-status-clienterr group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteCollection(c);
                }}
                aria-label="Delete collection"
              >
                <IconTrash className="text-sm" />
              </button>
            </div>

            {expanded[c.id] &&
              c.requests.map((r) => (
                <div
                  key={r.id}
                  className="flex cursor-pointer items-center gap-2 py-1 pl-8 pr-2 hover:bg-pm-hover"
                  onClick={() => openSavedRequest(r)}
                >
                  <span className={`w-10 shrink-0 text-[10px] font-bold ${methodColor(r.method)}`}>
                    {r.method}
                  </span>
                  <span className="truncate text-pm-muted">{r.name}</span>
                </div>
              ))}
            {expanded[c.id] && c.requests.length === 0 && (
              <p className="py-1 pl-8 text-xs text-pm-faint">No saved requests</p>
            )}
          </div>
        ))}
      </div>

      <Modal
        open={creating}
        title="New Collection"
        onClose={() => setCreating(false)}
        footer={
          <>
            <button className="pm-btn-outline" onClick={() => setCreating(false)}>
              Cancel
            </button>
            <button className="pm-btn-primary" onClick={createCollection}>
              Create
            </button>
          </>
        }
      >
        <label className="mb-1 block text-xs text-pm-muted">Collection name</label>
        <input
          autoFocus
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createCollection()}
          placeholder="My API"
          className="pm-input w-full"
        />
      </Modal>
    </div>
  );
}
