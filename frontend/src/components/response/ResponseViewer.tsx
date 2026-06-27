"use client";

import { useState } from "react";
import type { Tab } from "@/store/useStore";
import { formatDuration, formatSize, statusColor, tryFormatJson } from "@/lib/utils";
import { JsonHighlight } from "./JsonHighlight";
import { IconCopy, IconSend } from "@/components/icons";
import { useStore } from "@/store/useStore";

type View = "pretty" | "raw" | "headers";

/** Renders the response of the active tab: status bar + Pretty/Raw/Headers. */
export function ResponseViewer({ tab }: { tab: Tab }) {
  const [view, setView] = useState<View>("pretty");
  const toast = useStore((s) => s.toast);
  const res = tab.response;

  // ----- Empty / loading / error states ----- //
  if (tab.loading) {
    return (
      <div className="relative flex h-full flex-col">
        <div className="pm-progress-bar relative h-0.5 overflow-hidden bg-pm-raised" />
        <Centered text="Sending request…" />
      </div>
    );
  }

  if (!res) {
    return (
      <Centered
        icon
        text="Enter a URL and hit Send to see the response here."
        subtle="Response status, time, size, headers and body will appear in this pane."
      />
    );
  }

  if (!res.ok) {
    return (
      <div className="flex h-full flex-col">
        <StatusBar res={res} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <span className="text-3xl">⚠️</span>
          <p className="font-medium text-status-clienterr">Could not send request</p>
          <p className="max-w-md text-xs text-pm-muted">{res.error}</p>
        </div>
      </div>
    );
  }

  const isJson = (res.content_type ?? "").includes("json");
  const pretty = isJson ? tryFormatJson(res.body).formatted : res.body;

  const views: { id: View; label: string }[] = [
    { id: "pretty", label: "Pretty" },
    { id: "raw", label: "Raw" },
    { id: "headers", label: `Headers (${Object.keys(res.headers).length})` },
  ];

  return (
    <div className="flex h-full flex-col">
      <StatusBar res={res} />

      {/* View switch */}
      <div className="flex items-center border-b border-pm-border px-2">
        {views.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className={`pm-tab text-xs ${view === v.id ? "pm-tab-active" : ""}`}
          >
            {v.label}
          </button>
        ))}
        <button
          className="ml-auto pm-btn-ghost px-2 py-1 text-xs"
          onClick={() => {
            navigator.clipboard.writeText(res.body);
            toast("Response copied", "success");
          }}
        >
          <IconCopy className="text-sm" /> Copy
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-auto">
        {view === "pretty" &&
          (isJson ? (
            <JsonHighlight code={pretty} />
          ) : (
            <pre className="whitespace-pre-wrap break-words p-4 font-mono text-[12.5px] text-pm-text">
              {res.body || "(empty body)"}
            </pre>
          ))}

        {view === "raw" && (
          <pre className="whitespace-pre-wrap break-all p-4 font-mono text-[12.5px] text-pm-muted">
            {res.body || "(empty body)"}
          </pre>
        )}

        {view === "headers" && (
          <table className="w-full text-left text-[12.5px]">
            <tbody>
              {Object.entries(res.headers).map(([k, v]) => (
                <tr key={k} className="border-b border-pm-border">
                  <td className="w-1/3 px-4 py-1.5 font-mono text-method-put">{k}</td>
                  <td className="px-4 py-1.5 font-mono text-pm-text">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatusBar({ res }: { res: NonNullable<Tab["response"]> }) {
  return (
    <div className="flex items-center gap-4 border-b border-pm-border px-4 py-2 text-xs">
      {res.status_code != null && (
        <span className={`font-semibold ${statusColor(res.status_code)}`}>
          {res.status_code} {res.status_text}
        </span>
      )}
      <span className="text-pm-muted">
        Time: <span className="text-method-get">{formatDuration(res.duration_ms)}</span>
      </span>
      <span className="text-pm-muted">
        Size: <span className="text-method-get">{formatSize(res.size_bytes)}</span>
      </span>
      {res.resolved_url && (
        <span className="ml-auto max-w-[40%] truncate font-mono text-[11px] text-pm-faint">
          {res.resolved_url}
        </span>
      )}
    </div>
  );
}

function Centered({
  text,
  subtle,
  icon,
}: {
  text: string;
  subtle?: string;
  icon?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      {icon && <IconSend className="mb-1 text-3xl text-pm-divider" />}
      <p className="text-sm text-pm-muted">{text}</p>
      {subtle && <p className="max-w-sm text-xs text-pm-faint">{subtle}</p>}
    </div>
  );
}
