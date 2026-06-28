# API Client Platform — a Postman Clone

A functional clone of the Postman API client. Organise requests into
collections, build and **send real HTTP requests**, inspect responses, and
manage environments and variables — wrapped in a UI that closely mirrors
Postman's dark developer workspace.

The backend acts as a **request runner / proxy**: the browser cannot make
arbitrary cross-origin calls, so requests are executed server-side and the
normalized response (status, time, size, headers, body) is streamed back to
the client.

> Built for the Scaler SDE Fullstack assignment.

---

## ✨ Features

### Core (all implemented)

| # | Feature | Notes |
|---|---------|-------|
| 1 | **Workspace shell** | Resizable 3-pane layout, left sidebar with **Collections / History** tabs, tabbed open requests, top bar with method · URL · Send, environment selector |
| 2 | **Request builder** | All 7 methods (GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS); URL bar with live `{{variable}}` highlighting; **Params ⇄ URL two-way sync**; Headers editor; Body modes `none / raw (JSON·text) / form-data / x-www-form-urlencoded`; Auth `None / Bearer / Basic` |
| 3 | **Send & response viewer** | Real requests via the runner; **Pretty** (JSON syntax highlighting) / **Raw** / **Headers** views; status code, time, and size; graceful handling of timeouts, network errors, and invalid URLs |
| 4 | **Collections (CRUD)** | Create / rename / delete collections; save, edit, and delete requests; folders supported in the schema; everything persists in SQLite |
| 5 | **Environments & variables** | Create/manage environments; reference `{{vars}}` in URL, headers, and body; resolved at send time by the selected environment; persisted |
| 6 | **History** | Every sent request is recorded; click to repopulate the builder; persisted |
| 7 | **Postman experience** | Tabs, resizable panes, key/value tables, modals, search/filter, toasts, settings & "Coming Soon" placeholders |

### Bonus (implemented)

- **cURL code-snippet generation** — `Code` button on any request.
- **Postman Collection v2.1 import / export** — round-trips against the real spec.
- **Dark mode** (the default and only theme, matching Postman).
- **Keyboard shortcut** — `Ctrl / ⌘ + Enter` sends the active request.

### Mocked placeholders (per the spec)

Workspaces, Mock Servers, Monitors, API Docs, and Settings open a *"Coming
Soon"* dialog. Authentication assumes a single default user.

---

## 🧱 Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | **Next.js 14 (App Router) + TypeScript** | Modern React, file-based routing, first-class TS |
| Styling | **Tailwind CSS** | Postman's palette encoded as design tokens |
| State | **Zustand** | Minimal, ergonomic global store for tabs/env/toasts |
| Backend | **FastAPI (Python)** | Async, typed, automatic OpenAPI docs |
| HTTP runner | **httpx (async)** | Executes outbound requests server-side |
| ORM / DB | **SQLAlchemy 2.0 + SQLite** | Relational schema with enforced foreign keys |

No external icon, syntax-highlighter, or HTTP-client libraries on the frontend —
the icon set, JSON highlighter, and resizable panes are all hand-built and
explainable.

---

## 🏗️ Architecture

```
                 ┌─────────────────────────────────────────────┐
   Browser       │  Next.js (TypeScript)                        │
                 │  ┌─────────┐  ┌──────────────┐  ┌──────────┐ │
                 │  │ Sidebar │  │ RequestBuilder│  │ Response │ │
                 │  └─────────┘  └──────────────┘  └──────────┘ │
                 │         Zustand store  ·  typed api client    │
                 └───────────────────────┬─────────────────────┘
                                         │  fetch (JSON)
                                         ▼
                 ┌─────────────────────────────────────────────┐
   FastAPI       │  routers/ → services/ → models/ (SQLAlchemy) │
   backend       │                                              │
                 │  POST /api/run ──► services/runner.py ──┐     │
                 │   (resolve {{vars}}, execute via httpx) │     │
                 └─────────────────────────────────────────┼────┘
                                         │ persist          │ outbound
                                         ▼                  ▼
                                   SQLite (FK on)     The real internet
```

**Backend layering** keeps concerns separated and testable:

```
backend/app/
├── main.py            # app wiring, CORS, table creation
├── database.py        # engine, session, SQLite pragmas (FK + WAL)
├── models.py          # SQLAlchemy ORM — the schema
├── schemas.py         # Pydantic request/response contracts
├── seed.py            # sample data
├── routers/           # thin HTTP layer (collections, requests, environments,
│                      #                   history, runner, porting)
└── services/
    ├── runner.py      # outbound HTTP execution + response normalization
    └── variables.py   # {{variable}} resolution
```

**Frontend structure**:

```
frontend/src/
├── app/                 # Next.js App Router (layout, page, globals.css)
├── store/useStore.ts    # Zustand: tabs, collections, env, history, toasts
├── lib/                 # api client, types, variable + url-sync + codegen helpers
└── components/
    ├── Workspace.tsx     # the shell (resizable panes + shortcuts)
    ├── TopBar.tsx        # brand, env selector, placeholders
    ├── sidebar/          # Collections + History panels
    ├── builder/          # UrlBar, RequestBuilder, Body, Auth
    ├── response/         # ResponseViewer + JsonHighlight
    └── ui/               # Modal, Toasts, KeyValueEditor, Resizable, ComingSoon
```

---

## 🗄️ Database Schema

SQLite with foreign-key enforcement turned on. Structured payloads (headers,
params, auth, snapshots) live in JSON columns; the relational backbone
(collections → folders → requests, environments → variables) uses real
foreign keys with cascading deletes.

```
collections
├─ id (PK)
├─ name, description
└─ created_at, updated_at
        │ 1
        │
        ├──────────────∞ folders
        │               ├─ id (PK)
        │               ├─ name
        │               └─ collection_id (FK → collections, CASCADE)
        │                       │ 1
        │ 1                     │
        ▼ ∞                     ▼ ∞
      requests ────────────────┘ (folder_id FK → folders, SET NULL)
      ├─ id (PK)
      ├─ name, method, url
      ├─ query_params  (JSON: [{key,value,enabled}])
      ├─ headers       (JSON: [{key,value,enabled}])
      ├─ body_type     (none | raw | form-data | x-www-form-urlencoded)
      ├─ body_raw, body_language, body_form (JSON)
      ├─ auth          (JSON: {type, token? | username?,password?})
      ├─ sort_order
      ├─ collection_id (FK → collections, CASCADE)
      └─ folder_id     (FK → folders, SET NULL)

environments                       request_history
├─ id (PK)                         ├─ id (PK)
├─ name                            ├─ method, url
└─ created_at, updated_at          ├─ status_code, duration_ms, response_size
        │ 1                        ├─ request_snapshot (JSON — full builder state)
        ▼ ∞                        └─ created_at
  environment_variables
  ├─ id (PK)
  ├─ key, value, enabled
  └─ environment_id (FK → environments, CASCADE)
```

**Design decisions**

- **Why JSON columns for headers/params/auth?** They are unbounded, ordered,
  and only ever read/written as a whole alongside their parent request — a
  child table would add joins and ordering bookkeeping with no query benefit.
  The relational structure that *is* queried independently (collections,
  folders, environment variables) uses proper tables and FKs.
- **History stores a full request snapshot** so a history entry can repopulate
  the builder even after the original saved request is edited or deleted.
- **`PRAGMA foreign_keys=ON`** is set per-connection so cascades actually fire
  (SQLite disables FKs by default).

---

## 🔌 API Overview

Base URL: `http://127.0.0.1:8000`. Interactive docs at `/docs` (Swagger).

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Liveness check |
| `POST` | `/api/run` | **Execute a request** (resolves vars, runs via httpx, logs history) |
| `GET` | `/api/collections` | List collections (+ nested folders & requests) |
| `POST` | `/api/collections` | Create collection |
| `PATCH` | `/api/collections/{id}` | Rename / update collection |
| `DELETE` | `/api/collections/{id}` | Delete collection (cascade) |
| `POST` | `/api/collections/folders` | Create folder |
| `DELETE` | `/api/collections/folders/{id}` | Delete folder |
| `POST` | `/api/requests` | Create saved request |
| `GET` | `/api/requests/{id}` | Get a saved request |
| `PATCH` | `/api/requests/{id}` | Update a saved request |
| `DELETE` | `/api/requests/{id}` | Delete a saved request |
| `GET` | `/api/environments` | List environments (+ variables) |
| `POST` | `/api/environments` | Create environment |
| `PATCH` | `/api/environments/{id}` | Update environment / variables |
| `DELETE` | `/api/environments/{id}` | Delete environment |
| `GET` | `/api/history` | List history (most recent first) |
| `DELETE` | `/api/history/{id}` | Delete one history entry |
| `DELETE` | `/api/history` | Clear all history |
| `GET` | `/api/porting/export/{id}` | Export a collection as Postman v2.1 |
| `POST` | `/api/porting/import` | Import a Postman v2.1 collection |

**`POST /api/run` response envelope**

```jsonc
{
  "ok": true,
  "status_code": 200,
  "status_text": "OK",
  "duration_ms": 142,
  "size_bytes": 292,
  "headers": { "content-type": "application/json", ... },
  "body": "…",
  "content_type": "application/json; charset=utf-8",
  "error": null,
  "resolved_url": "https://jsonplaceholder.typicode.com/posts/1"
}
```

On failure, `ok` is `false` and `error` carries a human-readable message
(timeout / network error / invalid URL) — the UI renders this gracefully.

---

## 🚀 Getting Started

**Prerequisites:** Python 3.11+ and Node.js 18+.

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt

# Seed (idempotent — skips if already seeded) and start, in one command:
python -m app.seed && uvicorn app.main:app --reload --port 8000
```

Backend runs at `http://127.0.0.1:8000` (Swagger docs at `/docs`).

> `python -m app.seed` only inserts sample data when the database is empty, so
> it is safe to leave in the start command. Use `python -m app.seed --force`
> to wipe and reseed during local development.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm run dev
```

App runs at `http://127.0.0.1:3000`. It loads the seeded collections,
environments, and history immediately — pick the **JSONPlaceholder**
environment and hit **Send** on *List Posts* to see a real response.

---

## 🌱 Seed Data

`python -m app.seed` creates:

- **JSONPlaceholder API** — a 5-request CRUD collection using `{{base_url}}`.
- **Postman Echo Playground** — headers, Bearer auth, Basic auth, and a form POST
  (uses `postman-echo.com`, Postman's reliable echo service).
- **2 environments** — `JSONPlaceholder` and `Postman Echo` with `base_url` /
  `api_token` variables.
- **History entries** so the History tab is populated on first launch.

---

## 📦 Deployment

- **Backend** (Render / Railway): start command
  `python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
  The seed step is idempotent, so the sample data is created on the first boot
  and skipped on every restart (user data is never wiped). SQLite lives on the
  instance's disk — attach a persistent disk for durability.
- **Frontend** (Vercel): set `NEXT_PUBLIC_API_URL` to the deployed backend URL,
  build command `npm run build`.

---

## 📝 Assumptions

- **Single default user** — no auth, per the spec ("assume a default logged-in user").
- **CORS is open** in development so the Next.js origin can call the API.
- **`form-data` text fields only** — file uploads are out of scope; text fields
  are sent as real `multipart/form-data`.
- **Unknown `{{variables}}`** are left as literal text (matching Postman) so the
  user can see what failed to resolve; the URL bar highlights them in red.
- **Variable resolution happens on the backend** at send time, keeping a single
  source of truth; the frontend mirrors it only for preview/highlighting.
```
