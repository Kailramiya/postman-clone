"""
The outbound HTTP runner.

This is the heart of the "backend as proxy" requirement: the browser cannot
make arbitrary cross-origin requests, so the frontend hands us a fully
described request and we execute it server-side with `httpx`, then return a
normalized response envelope (status, timing, size, headers, body).

All failure modes (DNS errors, connection refused, timeouts, malformed URLs)
are caught and translated into a graceful `RunResponse(ok=False, error=...)`
so the UI never sees an unhandled 500.
"""
from __future__ import annotations

import base64
import time
from urllib.parse import urlencode, urlparse, urlunparse

import httpx

from ..schemas import RunRequest, RunResponse
from . import variables as vars_

# Methods that, per the HTTP spec, must not carry a request body.
_BODYLESS_METHODS = {"GET", "HEAD"}


def _build_url(base_url: str, params: list[dict]) -> str:
    """Merge resolved query params into the URL, preserving any already there."""
    if not base_url.strip():
        raise ValueError("URL is empty")

    # Default to http:// if the user omitted the scheme (Postman does this).
    if not urlparse(base_url).scheme:
        base_url = "http://" + base_url

    parsed = urlparse(base_url)
    if not parsed.netloc:
        raise ValueError(f"Invalid URL: {base_url!r}")

    extra = urlencode([(p["key"], p["value"]) for p in params])
    query = "&".join(q for q in (parsed.query, extra) if q)
    return urlunparse(parsed._replace(query=query))


def _apply_auth(auth: dict, headers: dict[str, str], variables: dict[str, str]) -> None:
    """Inject the Authorization header for the selected auth scheme."""
    auth_type = (auth or {}).get("type", "none")

    if auth_type == "bearer":
        token = vars_.resolve(auth.get("token", ""), variables) or ""
        if token:
            headers["Authorization"] = f"Bearer {token}"

    elif auth_type == "basic":
        username = vars_.resolve(auth.get("username", ""), variables) or ""
        password = vars_.resolve(auth.get("password", ""), variables) or ""
        token = base64.b64encode(f"{username}:{password}".encode()).decode()
        headers["Authorization"] = f"Basic {token}"


def _build_body(req: RunRequest, variables: dict[str, str], headers: dict[str, str]):
    """Translate the request body into httpx kwargs based on body type.

    Returns a dict of keyword arguments to splat into `client.request(...)`.
    We deliberately avoid httpx's `data=<list>` path (broken for repeated
    keys in httpx 0.28) and instead:
      • raw          → send the text as `content`
      • urlencoded   → urlencode ourselves (preserves duplicate keys)
      • form-data    → send as real multipart via `files`
    """
    if req.method in _BODYLESS_METHODS or req.body_type == "none":
        return {}

    if req.body_type == "raw":
        return {"content": (vars_.resolve(req.body_raw, variables) or "").encode()}

    pairs = vars_.resolve_pairs([p.model_dump() for p in req.body_form], variables)

    if req.body_type == "x-www-form-urlencoded":
        headers.setdefault("Content-Type", "application/x-www-form-urlencoded")
        body = urlencode([(p["key"], p["value"]) for p in pairs])
        return {"content": body.encode()}

    if req.body_type == "form-data":
        # (None, value) tells httpx to emit a plain multipart text field.
        return {"files": [(p["key"], (None, p["value"])) for p in pairs]}

    return {}


async def execute(req: RunRequest, variables: dict[str, str]) -> RunResponse:
    """Resolve variables, perform the request, and normalize the response."""
    try:
        url = _build_url(
            vars_.resolve(req.url, variables) or "",
            vars_.resolve_pairs([p.model_dump() for p in req.query_params], variables),
        )
    except ValueError as exc:
        return RunResponse(ok=False, error=str(exc))

    headers = {
        p["key"]: p["value"]
        for p in vars_.resolve_pairs([h.model_dump() for h in req.headers], variables)
    }
    _apply_auth(req.auth, headers, variables)

    body_kwargs = _build_body(req, variables, headers)

    started = time.perf_counter()
    try:
        async with httpx.AsyncClient(
            timeout=req.timeout_ms / 1000, follow_redirects=True
        ) as client:
            response = await client.request(
                req.method,
                url,
                headers=headers or None,
                **body_kwargs,
            )
    except httpx.TimeoutException:
        return RunResponse(
            ok=False, error=f"Request timed out after {req.timeout_ms} ms",
            duration_ms=int((time.perf_counter() - started) * 1000), resolved_url=url,
        )
    except httpx.RequestError as exc:
        return RunResponse(
            ok=False, error=f"Network error: {exc.__class__.__name__}: {exc}",
            duration_ms=int((time.perf_counter() - started) * 1000), resolved_url=url,
        )

    duration_ms = int((time.perf_counter() - started) * 1000)
    body_bytes = response.content

    return RunResponse(
        ok=True,
        status_code=response.status_code,
        status_text=response.reason_phrase,
        duration_ms=duration_ms,
        size_bytes=len(body_bytes),
        headers=dict(response.headers),
        body=body_bytes.decode(response.encoding or "utf-8", errors="replace"),
        content_type=response.headers.get("content-type"),
        resolved_url=url,
    )
