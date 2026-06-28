"""
Seed the database with sample data so the app is usable on first launch.

Usage:
  python -m app.seed            # idempotent — seeds only if the DB is empty
  python -m app.seed --force    # drop everything and reseed (local reset)

Designed to be safe to chain into the server start command: on a normal
restart it detects existing data and does nothing, so user-created
collections survive redeploys. Only `--force` is destructive.

Seeds:
  • Two collections of ready-to-send requests against public test APIs
    (jsonplaceholder.typicode.com and postman-echo.com)
  • Two environments ('JSONPlaceholder' and 'Postman Echo') with variables
  • A few history entries so the History tab is non-empty
"""
from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone

from .database import Base, SessionLocal, engine
from . import models


def _kv(key: str, value: str = "", enabled: bool = True) -> dict:
    return {"key": key, "value": value, "enabled": enabled}


def seed(force: bool = False) -> None:
    """Populate the database with sample data.

    With `force=True` the schema is dropped and rebuilt. Otherwise, if any
    collections already exist the function is a no-op (idempotent), making it
    safe to run on every server start.
    """
    if force:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    if not force:
        with SessionLocal() as existing:
            if existing.query(models.Collection).first() is not None:
                print("Database already seeded - skipping.")
                return

    db = SessionLocal()
    try:
        # ----------------------------------------------------------------- #
        #  Collection 1 — JSONPlaceholder CRUD
        # ----------------------------------------------------------------- #
        jsonplaceholder = models.Collection(
            name="JSONPlaceholder API",
            description="A sample CRUD collection against the free JSONPlaceholder test API.",
            requests=[
                models.Request(
                    name="List Posts",
                    method="GET",
                    url="{{base_url}}/posts",
                    query_params=[_kv("_limit", "10")],
                    sort_order=0,
                ),
                models.Request(
                    name="Get Post by ID",
                    method="GET",
                    url="{{base_url}}/posts/1",
                    sort_order=1,
                ),
                models.Request(
                    name="Create Post",
                    method="POST",
                    url="{{base_url}}/posts",
                    headers=[_kv("Content-Type", "application/json")],
                    body_type="raw",
                    body_language="json",
                    body_raw='{\n  "title": "Hello Postman Clone",\n  "body": "Sent from the runner",\n  "userId": 1\n}',
                    sort_order=2,
                ),
                models.Request(
                    name="Update Post",
                    method="PUT",
                    url="{{base_url}}/posts/1",
                    headers=[_kv("Content-Type", "application/json")],
                    body_type="raw",
                    body_language="json",
                    body_raw='{\n  "id": 1,\n  "title": "Updated title"\n}',
                    sort_order=3,
                ),
                models.Request(
                    name="Delete Post",
                    method="DELETE",
                    url="{{base_url}}/posts/1",
                    sort_order=4,
                ),
            ],
        )

        # ----------------------------------------------------------------- #
        #  Collection 2 — Postman Echo (auth, headers, form bodies)
        #  postman-echo.com is Postman's official, highly-reliable echo
        #  service (httpbin.org is frequently down / rate-limited).
        # ----------------------------------------------------------------- #
        echo = models.Collection(
            name="Postman Echo Playground",
            description="Demonstrates headers, auth, and body types via Postman's echo service.",
            requests=[
                models.Request(
                    name="Inspect Headers",
                    method="GET",
                    url="https://postman-echo.com/get",
                    headers=[_kv("X-Demo-Header", "postman-clone")],
                    sort_order=0,
                ),
                models.Request(
                    name="Bearer Auth",
                    method="GET",
                    url="https://postman-echo.com/get",
                    auth={"type": "bearer", "token": "{{api_token}}"},
                    sort_order=1,
                ),
                models.Request(
                    name="Basic Auth",
                    method="GET",
                    # postman-echo validates the credentials postman/password.
                    url="https://postman-echo.com/basic-auth",
                    auth={"type": "basic", "username": "postman", "password": "password"},
                    sort_order=2,
                ),
                models.Request(
                    name="Form Submit",
                    method="POST",
                    url="https://postman-echo.com/post",
                    body_type="x-www-form-urlencoded",
                    body_form=[_kv("framework", "fastapi"), _kv("client", "nextjs")],
                    sort_order=3,
                ),
            ],
        )

        db.add_all([jsonplaceholder, echo])

        # ----------------------------------------------------------------- #
        #  Environments
        # ----------------------------------------------------------------- #
        db.add_all(
            [
                models.Environment(
                    name="JSONPlaceholder",
                    variables=[
                        models.EnvironmentVariable(
                            key="base_url", value="https://jsonplaceholder.typicode.com"
                        ),
                        models.EnvironmentVariable(key="api_token", value="demo-token-123"),
                    ],
                ),
                models.Environment(
                    name="Postman Echo",
                    variables=[
                        models.EnvironmentVariable(key="base_url", value="https://postman-echo.com"),
                        models.EnvironmentVariable(key="api_token", value="echo-token-xyz"),
                    ],
                ),
            ]
        )

        # ----------------------------------------------------------------- #
        #  History (a few recent executed requests)
        # ----------------------------------------------------------------- #
        now = datetime.now(timezone.utc)
        db.add_all(
            [
                models.RequestHistory(
                    method="GET",
                    url="https://jsonplaceholder.typicode.com/posts/1",
                    status_code=200,
                    duration_ms=142,
                    response_size=292,
                    request_snapshot={
                        "method": "GET",
                        "url": "https://jsonplaceholder.typicode.com/posts/1",
                    },
                    created_at=now - timedelta(minutes=4),
                ),
                models.RequestHistory(
                    method="GET",
                    url="https://postman-echo.com/get",
                    status_code=200,
                    duration_ms=311,
                    response_size=181,
                    request_snapshot={"method": "GET", "url": "https://postman-echo.com/get"},
                    created_at=now - timedelta(minutes=2),
                ),
            ]
        )

        db.commit()
        print("Database seeded: 2 collections, 2 environments, 2 history entries.")
    finally:
        db.close()


if __name__ == "__main__":
    seed(force="--force" in sys.argv)
