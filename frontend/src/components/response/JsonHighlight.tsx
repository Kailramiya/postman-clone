"use client";

import { useMemo } from "react";

/**
 * Lightweight JSON syntax highlighter (no external dependency).
 * Tokenizes a pretty-printed JSON string and colors keys, strings, numbers,
 * booleans, and nulls. Falls back to plain text for non-JSON bodies.
 */
const TOKEN =
  /("(\\.|[^"\\])*"\s*:)|("(\\.|[^"\\])*")|(\b-?\d+(\.\d+)?([eE][+-]?\d+)?\b)|(\btrue\b|\bfalse\b)|(\bnull\b)/g;

function classFor(match: string): string {
  if (/:\s*$/.test(match)) return "text-method-put"; // key
  if (match.startsWith('"')) return "text-method-get"; // string
  if (match === "true" || match === "false") return "text-method-patch"; // boolean
  if (match === "null") return "text-pm-faint"; // null
  return "text-method-post"; // number
}

export function JsonHighlight({ code }: { code: string }) {
  const nodes = useMemo(() => {
    const out: React.ReactNode[] = [];
    let last = 0;
    let key = 0;
    for (const m of code.matchAll(TOKEN)) {
      const start = m.index ?? 0;
      if (start > last) out.push(<span key={key++}>{code.slice(last, start)}</span>);
      out.push(
        <span key={key++} className={classFor(m[0])}>
          {m[0]}
        </span>,
      );
      last = start + m[0].length;
    }
    if (last < code.length) out.push(<span key={key++}>{code.slice(last)}</span>);
    return out;
  }, [code]);

  return (
    <pre className="whitespace-pre-wrap break-words p-4 font-mono text-[12.5px] leading-relaxed text-pm-text">
      {nodes}
    </pre>
  );
}
