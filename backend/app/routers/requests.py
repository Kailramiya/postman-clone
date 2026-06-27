"""CRUD endpoints for saved requests."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/requests", tags=["requests"])


def _get_or_404(db: Session, request_id: int) -> models.Request:
    request = db.get(models.Request, request_id)
    if request is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Request not found")
    return request


def _serialize_pairs(value):
    """Pydantic KeyValue models → plain dicts for the JSON column."""
    if value is None:
        return None
    return [v.model_dump() if hasattr(v, "model_dump") else v for v in value]


@router.post("", response_model=schemas.RequestOut, status_code=status.HTTP_201_CREATED)
def create_request(payload: schemas.RequestCreate, db: Session = Depends(get_db)):
    if db.get(models.Collection, payload.collection_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Collection not found")

    data = payload.model_dump()
    for field in ("query_params", "headers", "body_form"):
        data[field] = _serialize_pairs(data.get(field)) or []
    request = models.Request(**data)
    db.add(request)
    db.commit()
    db.refresh(request)
    return request


@router.get("/{request_id}", response_model=schemas.RequestOut)
def get_request(request_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, request_id)


@router.patch("/{request_id}", response_model=schemas.RequestOut)
def update_request(
    request_id: int, payload: schemas.RequestUpdate, db: Session = Depends(get_db)
):
    request = _get_or_404(db, request_id)
    updates = payload.model_dump(exclude_unset=True)
    for field in ("query_params", "headers", "body_form"):
        if field in updates:
            updates[field] = _serialize_pairs(updates[field]) or []
    for field, value in updates.items():
        setattr(request, field, value)
    db.commit()
    db.refresh(request)
    return request


@router.delete("/{request_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_request(request_id: int, db: Session = Depends(get_db)):
    db.delete(_get_or_404(db, request_id))
    db.commit()
