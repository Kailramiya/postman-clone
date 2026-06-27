"""
{{variable}} resolution.

Postman lets users embed `{{token}}` placeholders in the URL, headers, and
body. At send time we substitute each placeholder with the value of the
matching variable from the active environment. Unknown placeholders are left
untouched (matching Postman, which would send the literal text) so the user
can see that a variable was not resolved.
"""
from __future__ import annotations

import re

_PLACEHOLDER = re.compile(r"\{\{\s*([\w.-]+)\s*\}\}")


def resolve(text: str | None, variables: dict[str, str]) -> str | None:
    """Replace every `{{key}}` in *text* with its value from *variables*."""
    if not text:
        return text

    def _sub(match: re.Match[str]) -> str:
        key = match.group(1)
        return variables.get(key, match.group(0))

    return _PLACEHOLDER.sub(_sub, text)


def resolve_pairs(
    pairs: list[dict], variables: dict[str, str]
) -> list[dict]:
    """Resolve `{{vars}}` inside the key and value of each enabled pair."""
    resolved: list[dict] = []
    for pair in pairs:
        if not pair.get("enabled", True):
            continue
        key = resolve(pair.get("key", ""), variables) or ""
        if not key:
            continue
        resolved.append({"key": key, "value": resolve(pair.get("value", ""), variables) or ""})
    return resolved
