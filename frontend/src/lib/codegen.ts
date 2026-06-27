/**
 * Bonus: generate a cURL command from a request (Postman's "Code" snippet).
 * Variables are intentionally left un-resolved so the snippet matches what
 * the user typed; the runner resolves them at send time.
 */
import type { ApiRequest } from "./types";

function quote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export function toCurl(req: ApiRequest): string {
  const parts: string[] = [`curl --location --request ${req.method} ${quote(buildUrl(req))}`];

  for (const h of req.headers) {
    if (h.enabled && h.key) parts.push(`--header ${quote(`${h.key}: ${h.value}`)}`);
  }

  if (req.auth.type === "bearer" && req.auth.token) {
    parts.push(`--header ${quote(`Authorization: Bearer ${req.auth.token}`)}`);
  } else if (req.auth.type === "basic") {
    parts.push(`--user ${quote(`${req.auth.username ?? ""}:${req.auth.password ?? ""}`)}`);
  }

  if (req.body_type === "raw" && req.body_raw) {
    parts.push(`--data-raw ${quote(req.body_raw)}`);
  } else if (req.body_type === "x-www-form-urlencoded" || req.body_type === "form-data") {
    for (const f of req.body_form) {
      if (f.enabled && f.key) {
        const flag = req.body_type === "form-data" ? "--form" : "--data-urlencode";
        parts.push(`${flag} ${quote(`${f.key}=${f.value}`)}`);
      }
    }
  }

  return parts.join(" \\\n  ");
}

function buildUrl(req: ApiRequest): string {
  const enabled = req.query_params.filter((p) => p.enabled && p.key);
  if (enabled.length === 0) return req.url;
  const qs = enabled.map((p) => `${encode(p.key)}=${encode(p.value)}`).join("&");
  return req.url.includes("?") ? `${req.url}&${qs}` : `${req.url}?${qs}`;
}

// Encode but leave {{vars}} readable.
function encode(value: string): string {
  return encodeURIComponent(value).replace(/%7B%7B/g, "{{").replace(/%7D%7D/g, "}}");
}
