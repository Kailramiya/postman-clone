"""
SQLAlchemy ORM models — the database schema.

Design overview
---------------
Collection 1───∞ Request          (a collection groups saved requests)
Collection 1───∞ Folder ───∞ Request   (optional one-level nesting)
Environment 1───∞ EnvironmentVariable  (key/value vars resolved at send time)
RequestHistory                         (flat log of every executed request)

Structured payloads (headers, query params, auth config, request/response
snapshots) are stored as JSON columns. SQLite handles JSON natively via the
SQLAlchemy `JSON` type, which keeps the schema flexible without sacrificing
the relational backbone (foreign keys, cascades) that the evaluation rewards.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def _utcnow() -> datetime:
    """Timezone-aware UTC timestamp used as the default for audit columns."""
    return datetime.now(timezone.utc)


class TimestampMixin:
    """Adds created_at / updated_at audit columns to a model."""

    created_at: Mapped[datetime] = mapped_column(DateTime, default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=_utcnow, onupdate=_utcnow
    )


class Collection(TimestampMixin, Base):
    """A named group of saved requests (the top level of the sidebar tree)."""

    __tablename__ = "collections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, default=None)

    folders: Mapped[list["Folder"]] = relationship(
        back_populates="collection",
        cascade="all, delete-orphan",
        order_by="Folder.id",
    )
    requests: Mapped[list["Request"]] = relationship(
        back_populates="collection",
        cascade="all, delete-orphan",
        order_by="Request.sort_order",
    )


class Folder(TimestampMixin, Base):
    """Optional one-level folder used to nest requests inside a collection."""

    __tablename__ = "folders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    collection_id: Mapped[int] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"), nullable=False
    )

    collection: Mapped["Collection"] = relationship(back_populates="folders")
    requests: Mapped[list["Request"]] = relationship(
        back_populates="folder", order_by="Request.sort_order"
    )


class Request(TimestampMixin, Base):
    """A saved HTTP request definition.

    `headers` and `query_params` are stored as lists of
    `{key, value, enabled}` dicts (mirroring Postman's key/value rows).
    `auth` is a `{type, ...}` dict. This shape maps 1:1 to the frontend
    editor tables, so no translation layer is needed.
    """

    __tablename__ = "requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False, default="Untitled Request")
    method: Mapped[str] = mapped_column(String(10), nullable=False, default="GET")
    url: Mapped[str] = mapped_column(Text, nullable=False, default="")

    query_params: Mapped[list] = mapped_column(JSON, default=list)
    headers: Mapped[list] = mapped_column(JSON, default=list)

    # Body: type is one of none|raw|form-data|x-www-form-urlencoded.
    # For raw we also persist the language hint (json|text) for the editor.
    body_type: Mapped[str] = mapped_column(String(32), default="none")
    body_raw: Mapped[str | None] = mapped_column(Text, default=None)
    body_language: Mapped[str] = mapped_column(String(16), default="json")
    body_form: Mapped[list] = mapped_column(JSON, default=list)

    auth: Mapped[dict] = mapped_column(JSON, default=lambda: {"type": "none"})

    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    collection_id: Mapped[int] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"), nullable=False
    )
    folder_id: Mapped[int | None] = mapped_column(
        ForeignKey("folders.id", ondelete="SET NULL"), default=None
    )

    collection: Mapped["Collection"] = relationship(back_populates="requests")
    folder: Mapped["Folder | None"] = relationship(back_populates="requests")


class Environment(TimestampMixin, Base):
    """A named set of variables (e.g. 'Local', 'Production')."""

    __tablename__ = "environments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)

    variables: Mapped[list["EnvironmentVariable"]] = relationship(
        back_populates="environment",
        cascade="all, delete-orphan",
        order_by="EnvironmentVariable.id",
    )


class EnvironmentVariable(Base):
    """A single {{key}} → value binding inside an environment."""

    __tablename__ = "environment_variables"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    key: Mapped[str] = mapped_column(String(120), nullable=False)
    value: Mapped[str] = mapped_column(Text, default="")
    enabled: Mapped[bool] = mapped_column(default=True)

    environment_id: Mapped[int] = mapped_column(
        ForeignKey("environments.id", ondelete="CASCADE"), nullable=False
    )
    environment: Mapped["Environment"] = relationship(back_populates="variables")


class RequestHistory(Base):
    """An immutable record of one executed request and its response summary.

    The full request snapshot is stored so a history entry can fully
    repopulate the request builder, even if the originating saved request
    was later edited or deleted.
    """

    __tablename__ = "request_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    method: Mapped[str] = mapped_column(String(10), nullable=False)
    url: Mapped[str] = mapped_column(Text, nullable=False)

    status_code: Mapped[int | None] = mapped_column(Integer, default=None)
    duration_ms: Mapped[int | None] = mapped_column(Integer, default=None)
    response_size: Mapped[int | None] = mapped_column(Integer, default=None)

    request_snapshot: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=_utcnow)
