"use client";

import type { KeyValue } from "@/lib/types";
import { IconTrash } from "@/components/icons";

interface Props {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

/**
 * Reusable Postman-style key/value table. An empty trailing row is always
 * rendered so the user can keep adding pairs without a separate "+ Add"
 * button (this is how Postman's tables behave).
 */
export function KeyValueEditor({
  rows,
  onChange,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
}: Props) {
  // Display rows = stored rows + one blank "ghost" row for new input.
  const display = [...rows, { key: "", value: "", enabled: true }];

  function update(index: number, patch: Partial<KeyValue>) {
    const next = display.map((r, i) => (i === index ? { ...r, ...patch } : r));
    // Drop the trailing blank rows except keep meaningful ones.
    onChange(next.filter((r, i) => i < next.length - 1 || r.key || r.value));
  }

  function remove(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <div className="overflow-hidden rounded border border-pm-border">
      <table className="w-full border-collapse text-pm-text">
        <thead>
          <tr className="bg-pm-raised text-left text-pm-muted">
            <th className="w-9 border-b border-pm-border px-2 py-1.5"></th>
            <th className="border-b border-r border-pm-border px-2 py-1.5 font-medium">Key</th>
            <th className="border-b border-pm-border px-2 py-1.5 font-medium">Value</th>
            <th className="w-9 border-b border-pm-border"></th>
          </tr>
        </thead>
        <tbody>
          {display.map((row, i) => {
            const isGhost = i === display.length - 1;
            return (
              <tr key={i} className="group hover:bg-pm-panel">
                <td className="border-b border-pm-border px-2 py-1 text-center">
                  {!isGhost && (
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) => update(i, { enabled: e.target.checked })}
                      className="accent-orange"
                    />
                  )}
                </td>
                <td className="border-b border-r border-pm-border p-0">
                  <input
                    value={row.key}
                    placeholder={keyPlaceholder}
                    onChange={(e) => update(i, { key: e.target.value })}
                    className="w-full bg-transparent px-2 py-1.5 font-mono text-[12.5px] outline-none placeholder:text-pm-faint"
                  />
                </td>
                <td className="border-b border-pm-border p-0">
                  <input
                    value={row.value}
                    placeholder={valuePlaceholder}
                    onChange={(e) => update(i, { value: e.target.value })}
                    className="w-full bg-transparent px-2 py-1.5 font-mono text-[12.5px] outline-none placeholder:text-pm-faint"
                  />
                </td>
                <td className="border-b border-pm-border px-1 text-center">
                  {!isGhost && (
                    <button
                      onClick={() => remove(i)}
                      className="text-pm-faint opacity-0 transition-opacity hover:text-status-clienterr group-hover:opacity-100"
                      aria-label="Remove row"
                    >
                      <IconTrash className="text-sm" />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
