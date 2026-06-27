"""The /api/run endpoint: execute a request and record it in history."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..services import runner

router = APIRouter(prefix="/api", tags=["runner"])


def _environment_variables(db: Session, environment_id: int | None) -> dict[str, str]:
    """Build a {key: value} map from the active environment's enabled vars."""
    if environment_id is None:
        return {}
    env = db.get(models.Environment, environment_id)
    if env is None:
        return {}
    return {v.key: v.value for v in env.variables if v.enabled and v.key}


@router.post("/run", response_model=schemas.RunResponse)
async def run_request(payload: schemas.RunRequest, db: Session = Depends(get_db)):
    """Resolve variables, execute the request server-side, log it, and return."""
    variables = _environment_variables(db, payload.environment_id)
    result = await runner.execute(payload, variables)

    if payload.save_history:
        db.add(
            models.RequestHistory(
                method=payload.method,
                url=result.resolved_url or payload.url,
                status_code=result.status_code,
                duration_ms=result.duration_ms,
                response_size=result.size_bytes,
                request_snapshot=payload.model_dump(exclude={"save_history"}),
            )
        )
        db.commit()

    return result
