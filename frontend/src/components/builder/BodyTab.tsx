"use client";

import type { ApiRequest, BodyType } from "@/lib/types";
import { KeyValueEditor } from "@/components/ui/KeyValueEditor";
import { tryFormatJson } from "@/lib/utils";

interface Props {
  request: ApiRequest;
  onChange: (patch: Partial<ApiRequest>) => void;
}

const BODY_TYPES: { id: BodyType; label: string }[] = [
  { id: "none", label: "none" },
  { id: "raw", label: "raw" },
  { id: "form-data", label: "form-data" },
  { id: "x-www-form-urlencoded", label: "x-www-form-urlencoded" },
];

/** Body editor: none / raw (with JSON beautify) / form-data / urlencoded. */
export function BodyTab({ request, onChange }: Props) {
  function beautify() {
    const { formatted, valid } = tryFormatJson(request.body_raw ?? "");
    if (valid) onChange({ body_raw: formatted });
  }

  return (
    <div className="flex h-full flex-col">
      {/* Body-type radio row */}
      <div className="flex flex-wrap items-center gap-4 border-b border-pm-border px-4 py-2 text-xs">
        {BODY_TYPES.map((t) => (
          <label key={t.id} className="flex cursor-pointer items-center gap-1.5">
            <input
              type="radio"
              name="body-type"
              checked={request.body_type === t.id}
              onChange={() => onChange({ body_type: t.id })}
              className="accent-orange"
            />
            <span className={request.body_type === t.id ? "text-pm-text" : "text-pm-muted"}>
              {t.label}
            </span>
          </label>
        ))}

        {request.body_type === "raw" && (
          <div className="ml-auto flex items-center gap-2">
            <select
              value={request.body_language}
              onChange={(e) => onChange({ body_language: e.target.value })}
              className="pm-input py-1 text-xs"
            >
              <option value="json">JSON</option>
              <option value="text">Text</option>
            </select>
            {request.body_language === "json" && (
              <button className="pm-btn-ghost px-2 py-1 text-xs" onClick={beautify}>
                Beautify
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body content */}
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {request.body_type === "none" && (
          <p className="py-10 text-center text-xs text-pm-faint">
            This request does not have a body.
          </p>
        )}

        {request.body_type === "raw" && (
          <textarea
            value={request.body_raw ?? ""}
            onChange={(e) => onChange({ body_raw: e.target.value })}
            spellCheck={false}
            placeholder={request.body_language === "json" ? '{\n  "key": "value"\n}' : "Raw body"}
            className="h-full min-h-[200px] w-full resize-none rounded border border-pm-border bg-pm-input p-3 font-mono text-[12.5px] outline-none focus:border-orange/70"
          />
        )}

        {(request.body_type === "form-data" ||
          request.body_type === "x-www-form-urlencoded") && (
          <KeyValueEditor
            rows={request.body_form}
            onChange={(body_form) => onChange({ body_form })}
          />
        )}
      </div>
    </div>
  );
}
