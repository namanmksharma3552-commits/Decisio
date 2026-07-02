"""API routes for Decision operations."""

from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.decision import Decision
from app.models.project import Project
from app.schemas.decision import DecisionCreate, DecisionUpdate, DecisionResponse

router = APIRouter(prefix="/decisions", tags=["decisions"])


def _get_project_or_404(db: Session, project_id: UUID) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with id {project_id} not found",
        )
    return project


@router.post("", response_model=DecisionResponse, status_code=status.HTTP_201_CREATED)
def create_decision(
    decision: DecisionCreate,
    db: Session = Depends(get_db),
) -> DecisionResponse:
    """Create a new decision scoped to a project."""
    _get_project_or_404(db, decision.project_id)
    db_decision = Decision(**decision.model_dump())
    db.add(db_decision)
    db.commit()
    db.refresh(db_decision)
    return DecisionResponse.model_validate(db_decision)


@router.get("", response_model=List[DecisionResponse])
def get_decisions(
    project_id: UUID = Query(..., description="Filter decisions by project"),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> List[DecisionResponse]:
    """Get all decisions for a project."""
    _get_project_or_404(db, project_id)
    decisions = (
        db.query(Decision)
        .filter(Decision.project_id == project_id)
        .order_by(Decision.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [DecisionResponse.model_validate(d) for d in decisions]


@router.get("/{decision_id}", response_model=DecisionResponse)
def get_decision(
    decision_id: UUID,
    project_id: Optional[UUID] = Query(None, description="Optional project scope check"),
    db: Session = Depends(get_db),
) -> DecisionResponse:
    """Get a specific decision by ID."""
    decision = db.query(Decision).filter(Decision.id == decision_id).first()
    if not decision:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Decision with id {decision_id} not found",
        )
    if project_id and decision.project_id != project_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Decision with id {decision_id} not found in this project",
        )
    return DecisionResponse.model_validate(decision)
