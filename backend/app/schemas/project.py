"""Pydantic schemas for Project model."""

from datetime import datetime
from pydantic import BaseModel, Field
from uuid import UUID


class ProjectCreate(BaseModel):
    """Schema for creating a Project."""
    name: str = Field(..., min_length=1, max_length=255)


class ProjectResponse(BaseModel):
    """Schema for Project response."""
    id: UUID
    name: str
    created_at: datetime

    class Config:
        from_attributes = True
