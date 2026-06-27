"""
FastAPI application entry point.

Wires together the routers, enables CORS for the Next.js dev server, and
creates the database tables on startup. The app is intentionally thin — all
domain logic lives in `services/` and the routers stay declarative.
"""
from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import (
    collections,
    environments,
    history,
    porting,
    requests as requests_router,
    runner,
)

app = FastAPI(
    title="API Client Platform",
    description="A Postman-style API client. The backend runs outbound HTTP "
    "requests on behalf of the browser and persists collections, "
    "environments, and history.",
    version="1.0.0",
)

# The frontend runs on a different origin in development; allow it through.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _create_tables() -> None:
    Base.metadata.create_all(bind=engine)


@app.get("/api/health", tags=["meta"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(collections.router)
app.include_router(requests_router.router)
app.include_router(environments.router)
app.include_router(history.router)
app.include_router(runner.router)
app.include_router(porting.router)
