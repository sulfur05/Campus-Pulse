from pathlib import Path
import sys
from datetime import datetime

PROJECT_ROOT = Path(__file__).resolve().parents[3]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app import models
from ml.complaint_intelligence.complaint_intelligence import (
    analyze_complaint
)


def analyze_new_complaint(db, title, description, location):

    existing_complaints = (
        db.query(models.Complaint).all()
    )

    analysis = analyze_complaint(
        title=title,
        description=description,
        location=location,
        existing_complaints=existing_complaints,
        created_at=datetime.utcnow()
    )

    return analysis