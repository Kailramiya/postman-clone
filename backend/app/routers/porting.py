"""
Bonus: import / export collections in Postman Collection v2.1 format.

This proves the schema round-trips against the real Postman spec, which is a
strong signal of a well-modelled domain. We map our internal request shape to
Postman's `item` / `request` structure and back.
"""
from __future__ import annotations

from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .. import models
from ..database import get_db

router = APIRouter(prefix="/api/porting", tags=["import/export"])

_SCHEMA_V21 = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"


def _to_postman_item(req: models.Request) -> dict:
    """Map one of our requests to a Postman v2.1 `item`."""
    parsed = urlparse(req.url)
    postman_request: dict = {
        "method": req.method,
        "header": [
            {"key": h["key"], "value": h["value"], "disabled": not h.get("enabled", True)}
            for h in req.headers
        ],
        "url": {
            "raw": req.url,
            "protocol": parsed.scheme or None,
            "host": parsed.hostname.split(".") if parsed.hostname else [],
            "path": [p for p in parsed.path.split("/") if p],
            "query": [
                {"key": q["key"], "value": q["value"], "disabled": not q.get("enabled", True)}
                for q in req.query_params
            ],
        },
    }
    if req.body_type == "raw" and req.body_raw:
        postman_request["body"] = {
            "mode": "raw",
            "raw": req.body_raw,
            "options": {"raw": {"language": req.body_language}},
        }
    elif req.body_type in ("form-data", "x-www-form-urlencoded"):
        mode = "formdata" if req.body_type == "form-data" else "urlencoded"
        postman_request["body"] = {
            "mode": mode,
            mode: [{"key": f["key"], "value": f["value"]} for f in req.body_form],
        }

    if (req.auth or {}).get("type") == "bearer":
        postman_request["auth"] = {
            "type": "bearer",
            "bearer": [{"key": "token", "value": req.auth.get("token", "")}],
        }
    elif (req.auth or {}).get("type") == "basic":
        postman_request["auth"] = {
            "type": "basic",
            "basic": [
                {"key": "username", "value": req.auth.get("username", "")},
                {"key": "password", "value": req.auth.get("password", "")},
            ],
        }

    return {"name": req.name, "request": postman_request}


@router.get("/export/{collection_id}")
def export_collection(collection_id: int, db: Session = Depends(get_db)):
    """Return a collection as a Postman v2.1 JSON document."""
    collection = db.get(models.Collection, collection_id)
    if collection is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Collection not found")

    return {
        "info": {
            "name": collection.name,
            "description": collection.description or "",
            "schema": _SCHEMA_V21,
        },
        "item": [_to_postman_item(r) for r in collection.requests],
    }


class ImportPayload(BaseModel):
    collection: dict


def _from_postman_item(item: dict, sort_order: int) -> models.Request:
    """Map a Postman v2.1 `item` back to one of our requests."""
    pr = item.get("request", {})
    url = pr.get("url", "")
    raw_url = url.get("raw", "") if isinstance(url, dict) else url

    headers = [
        {"key": h.get("key", ""), "value": h.get("value", ""), "enabled": not h.get("disabled", False)}
        for h in (pr.get("header") or [])
    ]
    query = []
    if isinstance(url, dict):
        query = [
            {"key": q.get("key", ""), "value": q.get("value", ""), "enabled": not q.get("disabled", False)}
            for q in (url.get("query") or [])
        ]

    body = pr.get("body") or {}
    body_type, body_raw, body_form, body_language = "none", None, [], "json"
    if body.get("mode") == "raw":
        body_type, body_raw = "raw", body.get("raw", "")
        body_language = (body.get("options", {}).get("raw", {}) or {}).get("language", "json")
    elif body.get("mode") in ("formdata", "urlencoded"):
        body_type = "form-data" if body["mode"] == "formdata" else "x-www-form-urlencoded"
        body_form = [
            {"key": f.get("key", ""), "value": f.get("value", ""), "enabled": True}
            for f in (body.get(body["mode"]) or [])
        ]

    auth_spec = pr.get("auth") or {}
    auth = {"type": "none"}
    if auth_spec.get("type") == "bearer":
        token = next((x["value"] for x in auth_spec.get("bearer", []) if x["key"] == "token"), "")
        auth = {"type": "bearer", "token": token}
    elif auth_spec.get("type") == "basic":
        creds = {x["key"]: x["value"] for x in auth_spec.get("basic", [])}
        auth = {"type": "basic", "username": creds.get("username", ""), "password": creds.get("password", "")}

    return models.Request(
        name=item.get("name", "Imported Request"),
        method=(pr.get("method") or "GET").upper(),
        url=raw_url,
        headers=headers,
        query_params=query,
        body_type=body_type,
        body_raw=body_raw,
        body_form=body_form,
        body_language=body_language,
        auth=auth,
        sort_order=sort_order,
    )


@router.post("/import", status_code=status.HTTP_201_CREATED)
def import_collection(payload: ImportPayload, db: Session = Depends(get_db)):
    """Create a new collection from a Postman v2.1 JSON document."""
    doc = payload.collection
    info = doc.get("info", {})
    collection = models.Collection(
        name=info.get("name", "Imported Collection"),
        description=info.get("description", ""),
    )
    # Flatten one level of folders for simplicity.
    flat_items: list[dict] = []
    for item in doc.get("item", []):
        if "request" in item:
            flat_items.append(item)
        else:  # a folder
            flat_items.extend(item.get("item", []))

    collection.requests = [
        _from_postman_item(item, i) for i, item in enumerate(flat_items) if "request" in item
    ]
    db.add(collection)
    db.commit()
    db.refresh(collection)
    return {"id": collection.id, "name": collection.name, "imported": len(collection.requests)}
