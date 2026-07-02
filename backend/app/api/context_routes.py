"""API routes for ProjectContext operations."""

from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.project import Project
from app.models.project_context import ProjectContext
from app.schemas.project_context import (
    ProjectContextUpdate,
    ProjectContextResponse,
)

router = APIRouter(prefix="/project-context", tags=["project-context"])


def _get_project_or_404(db: Session, project_id: UUID) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with id {project_id} not found",
        )
    return project


@router.put("", response_model=ProjectContextResponse)
def update_project_context(
    context: ProjectContextUpdate,
    project_id: UUID = Query(..., description="Project to update context for"),
    db: Session = Depends(get_db),
) -> ProjectContextResponse:
    """Create or update project context for a specific project."""
    _get_project_or_404(db, project_id)

    existing_context = (
        db.query(ProjectContext)
        .filter(ProjectContext.project_id == project_id)
        .first()
    )

    if existing_context:
        update_data = context.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(existing_context, field, value)
        db.commit()
        db.refresh(existing_context)
        return ProjectContextResponse.model_validate(existing_context)

    if not all([context.team_size, context.expected_users, context.timeline_months]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="First context creation requires team_size, expected_users, and timeline_months",
        )
    new_context = ProjectContext(
        project_id=project_id,
        **context.model_dump(exclude_unset=True),
    )
    db.add(new_context)
    db.commit()
    db.refresh(new_context)
    return ProjectContextResponse.model_validate(new_context)


@router.get("", response_model=ProjectContextResponse)
def get_project_context(
    project_id: UUID = Query(..., description="Project to get context for"),
    db: Session = Depends(get_db),
) -> ProjectContextResponse:
    """Get project context for a specific project."""
    _get_project_or_404(db, project_id)

    context = (
        db.query(ProjectContext)
        .filter(ProjectContext.project_id == project_id)
        .first()
    )

    if not context:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No project context found for this project",
        )

    return ProjectContextResponse.model_validate(context)
