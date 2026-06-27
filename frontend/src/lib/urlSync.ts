/**
 * Two-way synchronisation between the URL string and the query-param table.
 *
 * Postman keeps these mirrored: typing `?a=1` in the URL fills the Params
 * table, and editing the table rewrites the URL's query string. We treat the
 * URL as canonical and derive params from it (and vice-versa) using these
 * pure helpers, which keeps the React state updates predictable.
 *
 * `{{variables}}` must survive untouched, so we split on `?` manually rather
 * than using the URL/URLSearchParams API (which would percent-encode braces).
 */
import type { KeyValue } from "./types";

/** Parse the query string of a URL into key/value rows. */
export function paramsFromUrl(url: string): KeyValue[] {
  const qIndex = url.indexOf("?");
  if (qIndex === -1) return [];
  const query = url.slice(qIndex + 1);
  if (!query) return [];
  return query.split("&").map((pair) => {
    const eq = pair.indexOf("=");
    const key = eq === -1 ? pair : pair.slice(0, eq);
    const value = eq === -1 ? "" : pair.slice(eq + 1);
    return { key: decodeSafe(key), value: decodeSafe(value), enabled: true };
  });
}

/** Rewrite a URL's query string from the enabled rows of a param table. */
export function urlWithParams(url: string, params: KeyValue[]): string {
  const base = url.split("?")[0];
  const query = params
    .filter((p) => p.enabled && (p.key || p.value))
    .map((p) => `${encodeSafe(p.key)}=${encodeSafe(p.value)}`)
    .join("&");
  return query ? `${base}?${query}` : base;
}

// Decode percent-encoding but tolerate malformed input (e.g. partial typing).
function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Encode reserved characters but keep {{variable}} braces human-readable.
function encodeSafe(value: string): string {
  return encodeURIComponent(value)
    .replace(/%7B%7B/g, "{{")
    .replace(/%7D%7D/g, "}}")
    .replace(/%20/g, "+");
}
