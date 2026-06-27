"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/store/useStore";
import { api } from "@/lib/api";
import type { EnvVar } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { KeyValueEditor } from "@/components/ui/KeyValueEditor";
import { IconPlus, IconTrash } from "@/components/icons";

/** Modal to create environments and edit their variables. */
export function EnvironmentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const environments = useStore((s) => s.environments);
  const refreshEnvironments = useStore((s) => s.refreshEnvironments);
  const toast = useStore((s) => s.toast);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [vars, setVars] = useState<EnvVar[]>([]);

  const selected = environments.find((e) => e.id === selectedId) ?? null;

  // Load the first / selected environment into the editor.
  useEffect(() => {
    if (!open) return;
    const env = environments.find((e) => e.id === selectedId) ?? environments[0] ?? null;
    if (env) {
      setSelectedId(env.id);
      setName(env.name);
      setVars(env.variables.map((v) => ({ ...v })));
    } else {
      setSelectedId(null);
      setName("");
      setVars([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedId, environments]);

  async function createEnv() {
    const env = await api.environments.create({ name: "New Environment", variables: [] });
    await refreshEnvironments();
    setSelectedId(env.id);
    toast("Environment created", "success");
  }

  async function save() {
    if (!selected) return;
    await api.environments.update(selected.id, {
      name: name.trim() || "Environment",
      variables: vars.map((v) => ({ key: v.key, value: v.value, enabled: v.enabled })),
    });
    await refreshEnvironments();
    toast("Environment saved", "success");
  }

  async function remove() {
    if (!selected) return;
    if (!confirm(`Delete environment "${selected.name}"?`)) return;
    await api.environments.remove(selected.id);
    setSelectedId(null);
    await refreshEnvironments();
    toast("Environment deleted", "info");
  }

  return (
    <Modal open={open} title="Manage Environments" onClose={onClose} width="max-w-3xl">
      <div className="flex h-[420px] gap-4">
        {/* Environment list */}
        <div className="flex w-52 shrink-0 flex-col rounded border border-pm-border">
          <button
            onClick={createEnv}
            className="flex items-center gap-1.5 border-b border-pm-border px-3 py-2 text-xs text-orange hover:bg-pm-hover"
          >
            <IconPlus className="text-sm" /> New environment
          </button>
          <div className="flex-1 overflow-y-auto">
            {environments.map((e) => (
              <button
                key={e.id}
                onClick={() => setSelectedId(e.id)}
                className={`block w-full truncate px-3 py-2 text-left text-xs ${
                  e.id === selectedId ? "bg-pm-hover text-pm-text" : "text-pm-muted hover:bg-pm-panel"
                }`}
              >
                {e.name}
              </button>
            ))}
            {environments.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-pm-faint">No environments</p>
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="flex flex-1 flex-col">
          {selected ? (
            <>
              <div className="mb-3 flex items-center gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pm-input flex-1"
                  placeholder="Environment name"
                />
                <button className="pm-btn-ghost px-2 py-1.5" onClick={remove} aria-label="Delete">
                  <IconTrash className="text-base text-status-clienterr" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-auto">
                <KeyValueEditor
                  rows={vars}
                  onChange={(rows) => setVars(rows as EnvVar[])}
                  keyPlaceholder="Variable"
                />
              </div>
              <div className="mt-3 flex justify-end">
                <button className="pm-btn-primary" onClick={save}>
                  Save changes
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-pm-faint">
              Create an environment to add variables.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
