"use client";

import type { ApiRequest, Auth, AuthType } from "@/lib/types";

interface Props {
  request: ApiRequest;
  onChange: (patch: Partial<ApiRequest>) => void;
}

const AUTH_TYPES: { id: AuthType; label: string }[] = [
  { id: "none", label: "No Auth" },
  { id: "bearer", label: "Bearer Token" },
  { id: "basic", label: "Basic Auth" },
];

/** Authorization editor: None / Bearer Token / Basic Auth. */
export function AuthTab({ request, onChange }: Props) {
  const auth = request.auth;

  function patchAuth(patch: Partial<Auth>) {
    onChange({ auth: { ...auth, ...patch } });
  }

  return (
    <div className="flex h-full gap-6 p-4">
      {/* Type selector */}
      <div className="w-48 shrink-0">
        <label className="mb-1.5 block text-xs text-pm-muted">Type</label>
        <select
          value={auth.type}
          onChange={(e) => onChange({ auth: { type: e.target.value as AuthType } })}
          className="pm-input w-full"
        >
          {AUTH_TYPES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* Credentials */}
      <div className="flex-1 border-l border-pm-border pl-6">
        {auth.type === "none" && (
          <p className="py-10 text-center text-xs text-pm-faint">
            This request does not use any authorization.
          </p>
        )}

        {auth.type === "bearer" && (
          <div className="max-w-xl">
            <label className="mb-1.5 block text-xs text-pm-muted">Token</label>
            <input
              value={auth.token ?? ""}
              onChange={(e) => patchAuth({ token: e.target.value })}
              placeholder="{{api_token}} or paste a token"
              className="pm-input w-full font-mono"
            />
            <p className="mt-2 text-xs text-pm-faint">
              Sent as <code className="text-pm-muted">Authorization: Bearer &lt;token&gt;</code>
            </p>
          </div>
        )}

        {auth.type === "basic" && (
          <div className="grid max-w-xl grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs text-pm-muted">Username</label>
              <input
                value={auth.username ?? ""}
                onChange={(e) => patchAuth({ username: e.target.value })}
                className="pm-input w-full font-mono"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-pm-muted">Password</label>
              <input
                type="password"
                value={auth.password ?? ""}
                onChange={(e) => patchAuth({ password: e.target.value })}
                className="pm-input w-full font-mono"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
