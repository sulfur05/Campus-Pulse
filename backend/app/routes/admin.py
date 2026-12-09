from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app import models
from app.schemas.complaint import (
    ComplaintResponse,
    ComplaintStatusUpdate
)
from app.services import complaint_service

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


# View all complaints
@router.get("/complaints", response_model=list[ComplaintResponse])
def get_complaints(db: Session = Depends(get_db)):
    return complaint_service.get_all_complaints(db)


# View a specific complaint
@router.get("/complaints/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(
    complaint_id: int,
    db: Session = Depends(get_db)
):
    complaint = complaint_service.get_complaint_by_id(
        db, complaint_id
    )

    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    return complaint


# Update complaint status
@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintResponse)
def update_status(
    complaint_id: int,
    update_data: ComplaintStatusUpdate,
    db: Session = Depends(get_db)
):
    try:
        complaint = complaint_service.update_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=update_data.new_status,
            remarks=update_data.remarks,
            updated_by=None
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    return complaint

@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):

    total = db.query(models.Complaint).count()

    resolved = db.query(models.Complaint).filter(
        models.Complaint.status == "Resolved"
    ).count()

    pending = db.query(models.Complaint).filter(
        models.Complaint.status.in_([
            "Received",
            "Under Review"
        ])
    ).count()

    in_progress = db.query(models.Complaint).filter(
        models.Complaint.status == "In Progress"
    ).count()

    category_stats = (
        db.query(
            models.Complaint.category,
            func.count(models.Complaint.id)
        )
        .group_by(models.Complaint.category)
        .all()
    )

    return {
        "total_complaints": total,
        "resolved": resolved,
        "pending": pending,
        "in_progress": in_progress,
        "by_category": [
            {
                "category": category or "Uncategorized",
                "count": count
            }
            for category, count in category_stats
        ]
    }