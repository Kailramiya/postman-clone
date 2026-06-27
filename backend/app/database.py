"""
Database engine, session factory, and declarative base.

We use SQLAlchemy 2.0 with SQLite. The `check_same_thread=False` flag is
required because FastAPI may serve a single SQLite connection across threads,
and WAL mode gives us better read/write concurrency for the dev workload.
"""
from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker, Session

# Store the SQLite file next to the backend package so it is easy to find,
# back up, or delete during development.
DB_PATH = Path(__file__).resolve().parent.parent / "postman_clone.db"
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)


@event.listens_for(engine, "connect")
def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
    """Enable foreign-key enforcement and WAL mode on every connection.

    SQLite disables FK constraints by default; we turn them on so the
    relational integrity designed in `models.py` is actually enforced.
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """Declarative base shared by all ORM models."""


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a scoped session and always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
