/**
 * Shared domain types — mirror the backend Pydantic schemas 1:1 so the API
 * client is fully typed end-to-end.
 */

export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export type BodyType = "none" | "raw" | "form-data" | "x-www-form-urlencoded";

export interface KeyValue {
  key: string;
  value: string;
  enabled: boolean;
}

export type AuthType = "none" | "bearer" | "basic";

export interface Auth {
  type: AuthType;
  token?: string;
  username?: string;
  password?: string;
}

/** A request as edited in the builder / persisted on the server. */
export interface ApiRequest {
  id?: number;
  collection_id?: number;
  folder_id?: number | null;
  name: string;
  method: HttpMethod;
  url: string;
  query_params: KeyValue[];
  headers: KeyValue[];
  body_type: BodyType;
  body_raw?: string | null;
  body_language: string;
  body_form: KeyValue[];
  auth: Auth;
  sort_order?: number;
}

export interface Folder {
  id: number;
  name: string;
  collection_id: number;
}

export interface Collection {
  id: number;
  name: string;
  description?: string | null;
  folders: Folder[];
  requests: ApiRequest[];
  created_at: string;
  updated_at: string;
}

export interface EnvVar {
  id?: number;
  key: string;
  value: string;
  enabled: boolean;
}

export interface Environment {
  id: number;
  name: string;
  variables: EnvVar[];
}

export interface RunResponse {
  ok: boolean;
  status_code: number | null;
  status_text: string | null;
  duration_ms: number;
  size_bytes: number;
  headers: Record<string, string>;
  body: string;
  content_type: string | null;
  error: string | null;
  resolved_url: string | null;
}

export interface HistoryEntry {
  id: number;
  method: string;
  url: string;
  status_code: number | null;
  duration_ms: number | null;
  response_size: number | null;
  request_snapshot: Record<string, unknown>;
  created_at: string;
}

/** Factory for a blank request used when opening a new tab. */
export function blankRequest(): ApiRequest {
  return {
    name: "Untitled Request",
    method: "GET",
    url: "",
    query_params: [],
    headers: [],
    body_type: "none",
    body_raw: "",
    body_language: "json",
    body_form: [],
    auth: { type: "none" },
  };
}
