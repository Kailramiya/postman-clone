"""CRUD endpoints for environments and their variables.

Variables are replaced wholesale on update (the editor sends the full list),
which keeps the contract simple and avoids per-row diffing on the client.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/environments", tags=["environments"])


def _get_or_404(db: Session, environment_id: int) -> models.Environment:
    env = db.get(models.Environment, environment_id)
    if env is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Environment not found")
    return env


def _replace_variables(env: models.Environment, variables: list[schemas.EnvVarIn]) -> None:
    env.variables = [
        models.EnvironmentVariable(key=v.key, value=v.value, enabled=v.enabled)
        for v in variables
    ]


@router.get("", response_model=list[schemas.EnvironmentOut])
def list_environments(db: Session = Depends(get_db)):
    return db.query(models.Environment).order_by(models.Environment.id).all()


@router.post("", response_model=schemas.EnvironmentOut, status_code=status.HTTP_201_CREATED)
def create_environment(payload: schemas.EnvironmentCreate, db: Session = Depends(get_db)):
    env = models.Environment(name=payload.name)
    _replace_variables(env, payload.variables)
    db.add(env)
    db.commit()
    db.refresh(env)
    return env


@router.patch("/{environment_id}", response_model=schemas.EnvironmentOut)
def update_environment(
    environment_id: int, payload: schemas.EnvironmentUpdate, db: Session = Depends(get_db)
):
    env = _get_or_404(db, environment_id)
    if payload.name is not None:
        env.name = payload.name
    if payload.variables is not None:
        _replace_variables(env, payload.variables)
    db.commit()
    db.refresh(env)
    return env


@router.delete("/{environment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_environment(environment_id: int, db: Session = Depends(get_db)):
    db.delete(_get_or_404(db, environment_id))
    db.commit()
