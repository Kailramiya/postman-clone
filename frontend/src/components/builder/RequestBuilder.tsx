"use client";

import { useState } from "react";
import { useStore, type Tab } from "@/store/useStore";
import type { ApiRequest } from "@/lib/types";
import { variableMap } from "@/lib/variables";
import { urlWithParams } from "@/lib/urlSync";
import { toCurl } from "@/lib/codegen";
import { KeyValueEditor } from "@/components/ui/KeyValueEditor";
import { Modal } from "@/components/ui/Modal";
import { UrlBar } from "./UrlBar";
import { BodyTab } from "./BodyTab";
import { AuthTab } from "./AuthTab";
import { IconSave, IconCode, IconCopy } from "@/components/icons";

type SubTab = "params" | "headers" | "body" | "auth";

/** The full request-building pane for a single open tab. */
export function RequestBuilder({ tab }: { tab: Tab }) {
  const patchRequest = useStore((s) => s.patchRequest);
  const sendActive = useStore((s) => s.sendActive);
  const environments = useStore((s) => s.environments);
  const activeEnvId = useStore((s) => s.activeEnvId);
  const collections = useStore((s) => s.collections);
  const saveRequestToCollection = useStore((s) => s.saveRequestToCollection);
  const toast = useStore((s) => s.toast);

  const [sub, setSub] = useState<SubTab>("params");
  const [saveOpen, setSaveOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [saveName, setSaveName] = useState(tab.request.name);
  const [saveCollection, setSaveCollection] = useState<number | "">(
    collections[0]?.id ?? "",
  );

  const req = tab.request;
  const activeEnv = environments.find((e) => e.id === activeEnvId) ?? null;
  const vars = variableMap(activeEnv);

  const onChange = (patch: Partial<ApiRequest>) => patchRequest(tab.id, patch);

  // Editing the params table rewrites the URL query string (two-way sync).
  function onParamsChange(query_params: ApiRequest["query_params"]) {
    onChange({ query_params, url: urlWithParams(req.url, query_params) });
  }

  const counts = {
    params: req.query_params.filter((p) => p.enabled && p.key).length,
    headers: req.headers.filter((h) => h.enabled && h.key).length,
    body: req.body_type !== "none" ? 1 : 0,
    auth: req.auth.type !== "none" ? 1 : 0,
  };

  const subTabs: { id: SubTab; label: string; badge: number }[] = [
    { id: "params", label: "Params", badge: counts.params },
    { id: "headers", label: "Headers", badge: counts.headers },
    { id: "body", label: "Body", badge: counts.body },
    { id: "auth", label: "Authorization", badge: counts.auth },
  ];

  function openSave() {
    setSaveName(req.name);
    setSaveCollection((c) => c || collections[0]?.id || "");
    setSaveOpen(true);
  }

  async function confirmSave() {
    if (saveCollection === "") {
      toast("Create a collection first", "error");
      return;
    }
    await saveRequestToCollection(tab.id, Number(saveCollection), saveName.trim() || "Untitled Request");
    setSaveOpen(false);
  }

  return (
    <div className="flex h-full flex-col">
      <UrlBar
        request={req}
        variables={vars}
        loading={tab.loading}
        onChange={onChange}
        onSend={sendActive}
      />

      {/* Save / Code toolbar */}
      <div className="flex items-center gap-2 px-4 pb-2">
        <span className="text-xs text-pm-muted">
          {tab.savedRequestId ? "Saved request" : "Unsaved"}
          {tab.dirty && tab.savedRequestId && <span className="ml-1 text-orange">•</span>}
        </span>
        <div className="ml-auto flex gap-2">
          <button className="pm-btn-outline px-2.5 py-1 text-xs" onClick={() => setCodeOpen(true)}>
            <IconCode className="text-sm" /> Code
          </button>
          <button className="pm-btn-outline px-2.5 py-1 text-xs" onClick={openSave}>
            <IconSave className="text-sm" /> Save
          </button>
        </div>
      </div>

      {/* Sub-tab nav */}
      <div className="flex border-b border-pm-border px-2">
        {subTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`pm-tab text-xs ${sub === t.id ? "pm-tab-active" : ""}`}
          >
            {t.label}
            {t.badge > 0 && (
              <span className="ml-1.5 rounded-full bg-orange/20 px-1.5 text-[10px] text-orange">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      <div className="min-h-0 flex-1 overflow-auto">
        {sub === "params" && (
          <div className="p-4">
            <p className="mb-2 text-xs text-pm-muted">Query Params</p>
            <KeyValueEditor rows={req.query_params} onChange={onParamsChange} />
          </div>
        )}
        {sub === "headers" && (
          <div className="p-4">
            <p className="mb-2 text-xs text-pm-muted">Headers</p>
            <KeyValueEditor
              rows={req.headers}
              onChange={(headers) => onChange({ headers })}
              keyPlaceholder="Header"
            />
          </div>
        )}
        {sub === "body" && <BodyTab request={req} onChange={onChange} />}
        {sub === "auth" && <AuthTab request={req} onChange={onChange} />}
      </div>

      {/* Save modal */}
      <Modal
        open={saveOpen}
        title="Save Request"
        onClose={() => setSaveOpen(false)}
        footer={
          <>
            <button className="pm-btn-outline" onClick={() => setSaveOpen(false)}>
              Cancel
            </button>
            <button className="pm-btn-primary" onClick={confirmSave}>
              Save
            </button>
          </>
        }
      >
        <label className="mb-1 block text-xs text-pm-muted">Request name</label>
        <input
          autoFocus
          value={saveName}
          onChange={(e) => setSaveName(e.target.value)}
          className="pm-input mb-4 w-full"
        />
        <label className="mb-1 block text-xs text-pm-muted">Collection</label>
        <select
          value={saveCollection}
          onChange={(e) => setSaveCollection(e.target.value ? Number(e.target.value) : "")}
          className="pm-input w-full"
        >
          {collections.length === 0 && <option value="">No collections — create one</option>}
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Modal>

      {/* Code (cURL) modal */}
      <Modal open={codeOpen} title="Code snippet — cURL" onClose={() => setCodeOpen(false)} width="max-w-2xl">
        <div className="relative">
          <button
            className="pm-btn-outline absolute right-2 top-2 px-2 py-1 text-xs"
            onClick={() => {
              navigator.clipboard.writeText(toCurl(req));
              toast("Copied to clipboard", "success");
            }}
          >
            <IconCopy className="text-sm" /> Copy
          </button>
          <pre className="max-h-80 overflow-auto rounded border border-pm-border bg-pm-input p-4 font-mono text-[12px] text-method-get">
            {toCurl(req)}
          </pre>
        </div>
      </Modal>
    </div>
  );
}
