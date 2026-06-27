"""
Pydantic v2 schemas — the API request/response contracts.

Naming convention:
  *Create  → payload accepted when creating a resource
  *Update  → partial payload for PATCH-style updates (all fields optional)
  *Out     → shape returned to the client (mirrors the ORM model)
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

HttpMethod = Literal["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]
BodyType = Literal["none", "raw", "form-data", "x-www-form-urlencoded"]


class KeyValue(BaseModel):
    """A single row in a Postman-style key/value editor table."""

    key: str = ""
    value: str = ""
    enabled: bool = True


# --------------------------------------------------------------------------- #
#  Requests
# --------------------------------------------------------------------------- #
class RequestBase(BaseModel):
    name: str = "Untitled Request"
    method: HttpMethod = "GET"
    url: str = ""
    query_params: list[KeyValue] = Field(default_factory=list)
    headers: list[KeyValue] = Field(default_factory=list)
    body_type: BodyType = "none"
    body_raw: Optional[str] = None
    body_language: str = "json"
    body_form: list[KeyValue] = Field(default_factory=list)
    auth: dict[str, Any] = Field(default_factory=lambda: {"type": "none"})
    folder_id: Optional[int] = None
    sort_order: int = 0


class RequestCreate(RequestBase):
    collection_id: int


class RequestUpdate(BaseModel):
    name: Optional[str] = None
    method: Optional[HttpMethod] = None
    url: Optional[str] = None
    query_params: Optional[list[KeyValue]] = None
    headers: Optional[list[KeyValue]] = None
    body_type: Optional[BodyType] = None
    body_raw: Optional[str] = None
    body_language: Optional[str] = None
    body_form: Optional[list[KeyValue]] = None
    auth: Optional[dict[str, Any]] = None
    folder_id: Optional[int] = None
    sort_order: Optional[int] = None


class RequestOut(RequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    collection_id: int
    created_at: datetime
    updated_at: datetime


# --------------------------------------------------------------------------- #
#  Folders
# --------------------------------------------------------------------------- #
class FolderCreate(BaseModel):
    name: str
    collection_id: int


class FolderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    collection_id: int


# --------------------------------------------------------------------------- #
#  Collections
# --------------------------------------------------------------------------- #
class CollectionCreate(BaseModel):
    name: str
    description: Optional[str] = None


class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class CollectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    description: Optional[str] = None
    folders: list[FolderOut] = Field(default_factory=list)
    requests: list[RequestOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# --------------------------------------------------------------------------- #
#  Environments
# --------------------------------------------------------------------------- #
class EnvVarIn(BaseModel):
    key: str = ""
    value: str = ""
    enabled: bool = True


class EnvVarOut(EnvVarIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


class EnvironmentCreate(BaseModel):
    name: str
    variables: list[EnvVarIn] = Field(default_factory=list)


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = None
    variables: Optional[list[EnvVarIn]] = None


class EnvironmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    variables: list[EnvVarOut] = Field(default_factory=list)


# --------------------------------------------------------------------------- #
#  Runner (execute a request)
# --------------------------------------------------------------------------- #
class RunRequest(BaseModel):
    """A fully-specified request to execute. Variables are resolved server-side
    when an `environment_id` (or inline `variables` map) is supplied."""

    method: HttpMethod = "GET"
    url: str
    query_params: list[KeyValue] = Field(default_factory=list)
    headers: list[KeyValue] = Field(default_factory=list)
    body_type: BodyType = "none"
    body_raw: Optional[str] = None
    body_form: list[KeyValue] = Field(default_factory=list)
    auth: dict[str, Any] = Field(default_factory=lambda: {"type": "none"})
    environment_id: Optional[int] = None
    timeout_ms: int = 30000
    save_history: bool = True


class RunResponse(BaseModel):
    ok: bool
    status_code: Optional[int] = None
    status_text: Optional[str] = None
    duration_ms: int = 0
    size_bytes: int = 0
    headers: dict[str, str] = Field(default_factory=dict)
    body: str = ""
    content_type: Optional[str] = None
    error: Optional[str] = None
    resolved_url: Optional[str] = None


# --------------------------------------------------------------------------- #
#  History
# --------------------------------------------------------------------------- #
class HistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    method: str
    url: str
    status_code: Optional[int] = None
    duration_ms: Optional[int] = None
    response_size: Optional[int] = None
    request_snapshot: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
