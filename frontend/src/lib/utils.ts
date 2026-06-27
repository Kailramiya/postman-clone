/** Small presentation helpers shared across components. */
import type { HttpMethod } from "./types";

/** Tailwind text-color class for an HTTP method (matches Postman). */
export function methodColor(method: string): string {
  const map: Record<string, string> = {
    GET: "text-method-get",
    POST: "text-method-post",
    PUT: "text-method-put",
    PATCH: "text-method-patch",
    DELETE: "text-method-delete",
    HEAD: "text-method-head",
    OPTIONS: "text-method-options",
  };
  return map[method] ?? "text-pm-text";
}

/** Tailwind color class for an HTTP status code. */
export function statusColor(code: number | null): string {
  if (code == null) return "text-status-servererr";
  if (code < 300) return "text-status-success";
  if (code < 400) return "text-status-redirect";
  if (code < 500) return "text-status-clienterr";
  return "text-status-servererr";
}

/** Human-readable byte size. */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Human-readable duration. */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

/** Relative "time ago" for history rows. */
export function timeAgo(iso: string): string {
  const then = new Date(iso.endsWith("Z") ? iso : iso + "Z").getTime();
  const secs = Math.floor((Date.now() - then) / 1000);
  if (secs < 60) return "just now";
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

export const ALL_METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
];

/** Pretty-print JSON; return the original string if it isn't valid JSON. */
export function tryFormatJson(text: string): { formatted: string; valid: boolean } {
  try {
    return { formatted: JSON.stringify(JSON.parse(text), null, 2), valid: true };
  } catch {
    return { formatted: text, valid: false };
  }
}
