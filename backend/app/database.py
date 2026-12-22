from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from .config import settings

# SQLite configuration
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def migrate_db():
    """
    Safely migrates SQLite tables adding newly declared columns if absent.
    """
    with engine.connect() as conn:
        # Check incidents table columns
        result = conn.execute(text("PRAGMA table_info(incidents)"))
        existing_cols = {row[1] for row in result.fetchall()}
        
        needed_cols = [
            ("verification_status", "VARCHAR(32) DEFAULT 'VERIFIED'"),
            ("verification_confidence", "FLOAT DEFAULT 0.92"),
            ("verification_notes", "TEXT"),
            ("assigned_admin_id", "INTEGER"),
            ("assigned_admin_name", "VARCHAR(128) DEFAULT 'Central Municipal Dispatch'"),
            ("assignment_mode", "VARCHAR(32) DEFAULT 'AUTOMATIC'"),
            ("progress_percentage", "INTEGER DEFAULT 0"),
            ("work_notes", "TEXT"),
            ("severity_breakdown_json", "TEXT DEFAULT '{}'")
        ]
        
        for col_name, col_def in needed_cols:
            if col_name not in existing_cols:
                try:
                    conn.execute(text(f"ALTER TABLE incidents ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                except Exception:
                    pass

        # Check admin_profiles table columns
        try:
            res_admin = conn.execute(text("PRAGMA table_info(admin_profiles)"))
            existing_admin_cols = {row[1] for row in res_admin.fetchall()}
            if "password" not in existing_admin_cols and len(existing_admin_cols) > 0:
                conn.execute(text("ALTER TABLE admin_profiles ADD COLUMN password VARCHAR(128) DEFAULT 'admin123'"))
                conn.commit()
        except Exception:
            pass
