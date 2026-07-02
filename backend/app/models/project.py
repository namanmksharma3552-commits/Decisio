"""Workspace project model."""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class Project(Base):
    """A workspace project that scopes decisions and context."""

    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    decisions = relationship("Decision", back_populates="project", cascade="all, delete-orphan")
    context = relationship(
        "ProjectContext",
        back_populates="project",
        uselist=False,
        cascade="all, delete-orphan",
    )
