"""CRUD endpoints for collections and their folders."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/collections", tags=["collections"])


def _get_or_404(db: Session, collection_id: int) -> models.Collection:
    collection = db.get(models.Collection, collection_id)
    if collection is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Collection not found")
    return collection


@router.get("", response_model=list[schemas.CollectionOut])
def list_collections(db: Session = Depends(get_db)):
    """Return every collection with its nested folders and requests."""
    return db.query(models.Collection).order_by(models.Collection.id).all()


@router.post("", response_model=schemas.CollectionOut, status_code=status.HTTP_201_CREATED)
def create_collection(payload: schemas.CollectionCreate, db: Session = Depends(get_db)):
    collection = models.Collection(**payload.model_dump())
    db.add(collection)
    db.commit()
    db.refresh(collection)
    return collection


@router.get("/{collection_id}", response_model=schemas.CollectionOut)
def get_collection(collection_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, collection_id)


@router.patch("/{collection_id}", response_model=schemas.CollectionOut)
def update_collection(
    collection_id: int, payload: schemas.CollectionUpdate, db: Session = Depends(get_db)
):
    collection = _get_or_404(db, collection_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(collection, field, value)
    db.commit()
    db.refresh(collection)
    return collection


@router.delete("/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_collection(collection_id: int, db: Session = Depends(get_db)):
    db.delete(_get_or_404(db, collection_id))
    db.commit()


# --------------------------------------------------------------------------- #
#  Folders (nested under a collection)
# --------------------------------------------------------------------------- #
@router.post("/folders", response_model=schemas.FolderOut, status_code=status.HTTP_201_CREATED)
def create_folder(payload: schemas.FolderCreate, db: Session = Depends(get_db)):
    _get_or_404(db, payload.collection_id)
    folder = models.Folder(**payload.model_dump())
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


@router.delete("/folders/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_folder(folder_id: int, db: Session = Depends(get_db)):
    folder = db.get(models.Folder, folder_id)
    if folder is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found")
    db.delete(folder)
    db.commit()
