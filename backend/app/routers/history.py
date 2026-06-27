"""Read/clear endpoints for request history."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[schemas.HistoryOut])
def list_history(
    limit: int = Query(100, le=500), db: Session = Depends(get_db)
):
    """Most-recent-first list of executed requests."""
    return (
        db.query(models.RequestHistory)
        .order_by(models.RequestHistory.created_at.desc())
        .limit(limit)
        .all()
    )


@router.delete("/{history_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_history_entry(history_id: int, db: Session = Depends(get_db)):
    entry = db.get(models.RequestHistory, history_id)
    if entry is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "History entry not found")
    db.delete(entry)
    db.commit()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_history(db: Session = Depends(get_db)):
    db.query(models.RequestHistory).delete()
    db.commit()
