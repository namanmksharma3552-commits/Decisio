"""Initialize database tables and migrate legacy schema."""

from sqlalchemy import inspect, text

from app.core.database import Base, engine
from app.models.project import Project
from app.models.decision import Decision
from app.models.project_context import ProjectContext
from app.models.evaluation import DecisionContextSnapshot, DecisionEvaluation


def _column_exists(inspector, table: str, column: str) -> bool:
    if table not in inspector.get_table_names():
        return False
    return column in {col["name"] for col in inspector.get_columns(table)}


def migrate_db():
    """Add multi-project columns and backfill existing data."""
    inspector = inspect(engine)

    with engine.begin() as conn:
        if "projects" not in inspector.get_table_names():
            Project.__table__.create(bind=conn, checkfirst=True)
        else:
            Project.__table__.create(bind=conn, checkfirst=True)

        if not _column_exists(inspector, "decisions", "project_id"):
            conn.execute(
                text(
                    "ALTER TABLE decisions "
                    "ADD COLUMN IF NOT EXISTS project_id UUID"
                )
            )

        if not _column_exists(inspector, "project_contexts", "project_id"):
            conn.execute(
                text(
                    "ALTER TABLE project_contexts "
                    "ADD COLUMN IF NOT EXISTS project_id UUID"
                )
            )

    Base.metadata.create_all(bind=engine)

    from app.core.database import SessionLocal

    db = SessionLocal()
    try:
        default_project = db.query(Project).order_by(Project.created_at.asc()).first()
        if not default_project:
            default_project = Project(name="Default Project")
            db.add(default_project)
            db.commit()
            db.refresh(default_project)

        db.execute(
            text(
                "UPDATE decisions SET project_id = :pid WHERE project_id IS NULL"
            ),
            {"pid": str(default_project.id)},
        )
        contexts = db.query(ProjectContext).all()
        if len(contexts) > 1:
            latest = max(contexts, key=lambda c: c.updated_at)
            for ctx in contexts:
                if ctx.id != latest.id:
                    db.delete(ctx)
            db.commit()
            contexts = [latest]

        for ctx in contexts:
            if ctx.project_id is None:
                ctx.project_id = default_project.id
        db.commit()

        db.execute(
            text(
                "UPDATE project_contexts SET project_id = :pid "
                "WHERE project_id IS NULL"
            ),
            {"pid": str(default_project.id)},
        )
        db.commit()

        with engine.begin() as conn:
            conn.execute(
                text(
                    "ALTER TABLE decisions "
                    "ALTER COLUMN project_id SET NOT NULL"
                )
            )
            conn.execute(
                text(
                    "ALTER TABLE project_contexts "
                    "ALTER COLUMN project_id SET NOT NULL"
                )
            )
            conn.execute(
                text(
                    "DO $$ BEGIN "
                    "IF NOT EXISTS ("
                    "  SELECT 1 FROM pg_constraint WHERE conname = 'uq_project_contexts_project_id'"
                    ") THEN "
                    "ALTER TABLE project_contexts "
                    "ADD CONSTRAINT uq_project_contexts_project_id UNIQUE (project_id); "
                    "END IF; "
                    "END $$;"
                )
            )
            conn.execute(
                text(
                    "DO $$ BEGIN "
                    "IF NOT EXISTS ("
                    "  SELECT 1 FROM pg_constraint WHERE conname = 'fk_decisions_project_id'"
                    ") THEN "
                    "ALTER TABLE decisions "
                    "ADD CONSTRAINT fk_decisions_project_id "
                    "FOREIGN KEY (project_id) REFERENCES projects(id); "
                    "END IF; "
                    "END $$;"
                )
            )
            conn.execute(
                text(
                    "DO $$ BEGIN "
                    "IF NOT EXISTS ("
                    "  SELECT 1 FROM pg_constraint WHERE conname = 'fk_project_contexts_project_id'"
                    ") THEN "
                    "ALTER TABLE project_contexts "
                    "ADD CONSTRAINT fk_project_contexts_project_id "
                    "FOREIGN KEY (project_id) REFERENCES projects(id); "
                    "END IF; "
                    "END $$;"
                )
            )
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def init_db():
    """Create all database tables and run migrations."""
    migrate_db()
    print("Database tables created and migrated successfully!")


if __name__ == "__main__":
    init_db()
