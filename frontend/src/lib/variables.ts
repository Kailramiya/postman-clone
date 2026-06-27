/**
 * Client-side helpers for {{variable}} handling.
 *
 * The actual substitution at send time happens on the backend (so it stays
 * the single source of truth), but the UI also needs to (a) preview which
 * variables resolve and (b) highlight {{tokens}} in the URL bar. These pure
 * functions support both.
 */
import type { Environment } from "./types";

const TOKEN = /\{\{\s*([\w.-]+)\s*\}\}/g;

/** Build a {key: value} map from an environment's enabled variables. */
export function variableMap(env: Environment | null): Record<string, string> {
  if (!env) return {};
  const map: Record<string, string> = {};
  for (const v of env.variables) {
    if (v.enabled && v.key) map[v.key] = v.value;
  }
  return map;
}

/** Substitute {{vars}} in a string for preview/tooltip purposes. */
export function resolvePreview(text: string, vars: Record<string, string>): string {
  return text.replace(TOKEN, (full, key) => (key in vars ? vars[key] : full));
}

/** Split a string into literal + token segments for syntax highlighting. */
export interface Segment {
  text: string;
  isVar: boolean;
  resolved: boolean;
}

export function tokenize(text: string, vars: Record<string, string>): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), isVar: false, resolved: false });
    }
    segments.push({ text: match[0], isVar: true, resolved: match[1] in vars });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), isVar: false, resolved: false });
  }
  return segments;
}
