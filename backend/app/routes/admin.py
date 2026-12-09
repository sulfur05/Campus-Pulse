from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import cast, func, or_, String

from app.database import get_db
from app import models
from app.schemas.complaint import (
    ComplaintResponse,
    ComplaintStatusUpdate,
    AssignmentCreate,
    AssignmentResponse,
    DuplicateReviewDecision,
)
from app.services import complaint_service
from app.auth_utils import get_current_admin

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(get_current_admin)],
)


# View all complaints
@router.get("/complaints", response_model=list[ComplaintResponse])
def get_complaints(
    search: str | None = None,
    location: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(models.Complaint)
    if search and search.strip():
        needle = f"%{search.strip()}%"
        query = query.filter(or_(
            models.Complaint.title.ilike(needle),
            models.Complaint.description.ilike(needle),
            models.Complaint.location.ilike(needle),
            cast(models.Complaint.student_id, String).ilike(needle),
        ))
    if location and location.strip():
        query = query.filter(models.Complaint.location.ilike(f"%{location.strip()}%"))
    if date_from:
        query = query.filter(models.Complaint.created_at >= date_from)
    if date_to:
        query = query.filter(models.Complaint.created_at < date_to + timedelta(days=1))
    return query.order_by(models.Complaint.created_at.desc()).all()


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
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    try:
        complaint = complaint_service.update_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=update_data.new_status,
            remarks=update_data.remarks,
            updated_by=admin.id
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


@router.get("/complaints/{complaint_id}/assignments", response_model=list[AssignmentResponse])
def get_assignments(complaint_id: int, db: Session = Depends(get_db)):
    if not db.query(models.Complaint.id).filter_by(id=complaint_id).first():
        raise HTTPException(status_code=404, detail="Complaint not found.")
    records = db.query(models.ComplaintAssignment).filter_by(
        complaint_id=complaint_id
    ).order_by(models.ComplaintAssignment.created_at.desc()).all()
    return [
        AssignmentResponse(
            id=record.id,
            complaint_id=record.complaint_id,
            department=record.department,
            assignee=record.assignee,
            assigned_by=record.assigned_by,
            assigned_by_name=db.query(models.User.name).filter_by(id=record.assigned_by).scalar(),
            created_at=record.created_at,
        )
        for record in records
    ]


@router.patch("/complaints/{complaint_id}/assignment", response_model=AssignmentResponse)
def assign_complaint(
    complaint_id: int,
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    complaint = complaint_service.get_complaint_by_id(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    department = payload.department.strip()
    if not department:
        raise HTTPException(status_code=400, detail="Department cannot be empty.")
    assignee = payload.assignee.strip() if payload.assignee and payload.assignee.strip() else None
    complaint.department = department
    record = models.ComplaintAssignment(
        complaint_id=complaint.id,
        department=department,
        assignee=assignee,
        assigned_by=admin.id,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return AssignmentResponse(
        id=record.id,
        complaint_id=record.complaint_id,
        department=record.department,
        assignee=record.assignee,
        assigned_by=record.assigned_by,
        assigned_by_name=admin.name,
        created_at=record.created_at,
    )


@router.get("/duplicate-reviews")
def get_duplicate_reviews(
    decision: str = Query(default="pending", pattern="^(pending|merge|separate|all)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.DuplicateReview)
    if decision != "all":
        query = query.filter_by(decision=decision)
    reviews = query.order_by(models.DuplicateReview.created_at.desc()).all()
    response = []
    for review in reviews:
        complaint = complaint_service.get_complaint_by_id(db, review.complaint_id)
        matched = complaint_service.get_complaint_by_id(db, review.matched_complaint_id)
        if not complaint or not matched:
            continue
        response.append({
            "id": review.id,
            "similarity": review.similarity,
            "decision": review.decision,
            "review_note": review.review_note,
            "reviewed_at": review.reviewed_at,
            "created_at": review.created_at,
            "complaint": ComplaintResponse.model_validate(complaint).model_dump(mode="json"),
            "matched_complaint": ComplaintResponse.model_validate(matched).model_dump(mode="json"),
        })
    return response


@router.patch("/duplicate-reviews/{review_id}")
def decide_duplicate_review(
    review_id: int,
    payload: DuplicateReviewDecision,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    review = db.query(models.DuplicateReview).filter_by(id=review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Duplicate review not found.")
    if review.decision != "pending":
        raise HTTPException(status_code=409, detail="This potential match has already been reviewed.")
    if payload.decision == "merge":
        pair = [
            complaint_service.get_complaint_by_id(db, review.complaint_id),
            complaint_service.get_complaint_by_id(db, review.matched_complaint_id),
        ]
        if any(item is None for item in pair):
            raise HTTPException(status_code=404, detail="A complaint in this match no longer exists.")
        incident_ids = {item.id for item in pair}
        incident_ids.update(item.incident_id for item in pair if item.incident_id is not None)
        group = db.query(models.Complaint).filter(or_(
            models.Complaint.id.in_(incident_ids),
            models.Complaint.incident_id.in_(incident_ids),
        )).all()
        canonical_incident_id = min(incident_ids)
        for complaint in group:
            complaint.incident_id = canonical_incident_id

    review.decision = payload.decision
    review.review_note = payload.review_note.strip() if payload.review_note else None
    review.reviewed_by = admin.id
    review.reviewed_at = datetime.utcnow()
    db.commit()
    return {"id": review.id, "decision": review.decision, "reviewed_at": review.reviewed_at}
