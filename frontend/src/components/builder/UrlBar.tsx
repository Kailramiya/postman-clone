"use client";

import { useState, useRef, useEffect } from "react";
import type { ApiRequest, HttpMethod } from "@/lib/types";
import { ALL_METHODS, methodColor } from "@/lib/utils";
import { paramsFromUrl } from "@/lib/urlSync";
import { tokenize } from "@/lib/variables";
import { IconChevron, IconSend } from "@/components/icons";

interface Props {
  request: ApiRequest;
  variables: Record<string, string>;
  loading: boolean;
  onChange: (patch: Partial<ApiRequest>) => void;
  onSend: () => void;
}

/** Top request bar: method dropdown + URL input (with {{var}} highlight) + Send. */
export function UrlBar({ request, variables, loading, onChange, onSend }: Props) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function setMethod(method: HttpMethod) {
    onChange({ method });
    setOpen(false);
  }

  // Editing the URL re-derives the Params table (two-way sync).
  function setUrl(url: string) {
    onChange({ url, query_params: paramsFromUrl(url) });
  }

  const segments = tokenize(request.url, variables);

  return (
    <div className="flex items-stretch gap-2 px-4 py-3">
      <div className="flex flex-1 items-stretch rounded border border-pm-border bg-pm-input focus-within:border-orange/70">
        {/* Method selector */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen((o) => !o)}
            className={`flex h-full items-center gap-1.5 rounded-l px-3 font-bold ${methodColor(request.method)}`}
          >
            {request.method}
            <IconChevron className={`text-xs text-pm-muted transition-transform ${open ? "rotate-90" : ""}`} />
          </button>
          {open && (
            <div className="absolute left-0 top-full z-30 mt-1 w-36 overflow-hidden rounded border border-pm-divider bg-pm-raised shadow-xl">
              {ALL_METHODS.map((m) => (
                <button
                  key={m}
                  onClick={() => setMethod(m)}
                  className={`block w-full px-3 py-1.5 text-left font-bold hover:bg-pm-hover ${methodColor(m)}`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px self-stretch bg-pm-border" />

        {/* URL input with a highlight layer rendered behind the transparent text */}
        <div className="relative flex-1">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre px-3 font-mono text-[13px]"
          >
            {request.url ? (
              segments.map((s, i) => (
                <span
                  key={i}
                  className={
                    s.isVar
                      ? s.resolved
                        ? "var-token"
                        : "var-token-unresolved"
                      : "text-pm-text"
                  }
                >
                  {s.text}
                </span>
              ))
            ) : (
              <span className="text-pm-faint">Enter request URL</span>
            )}
          </div>
          <input
            value={request.url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") onSend();
            }}
            spellCheck={false}
            className="relative w-full bg-transparent px-3 py-2.5 font-mono text-[13px] text-transparent caret-pm-text outline-none"
          />
        </div>
      </div>

      <button
        className="pm-btn-primary min-w-[88px] px-5"
        onClick={onSend}
        disabled={loading}
      >
        {loading ? "Sending…" : <>Send <IconSend className="text-sm" /></>}
      </button>
    </div>
  );
}
