from sqlalchemy.orm import Session
from app import models
from app.schemas.complaint import ComplaintCreate
from app.services.classification_service import analyze_new_complaint

ALLOWED_STATUSES = {
    "Received",
    "Under Review",
    "In Progress",
    "Resolved",
    "Rejected"
}


def create_complaint(
    db: Session,
    complaint_data: ComplaintCreate,
    student_id: int
):
    analysis = analyze_new_complaint(
        db=db,
        title=complaint_data.title,
        description=complaint_data.description,
        location=complaint_data.location
    )

    new_complaint = models.Complaint(
        student_id=student_id,
        title=complaint_data.title,
        description=complaint_data.description,
        location=complaint_data.location,
        category=analysis["category"],
        department=analysis["department"],
        priority=analysis["priority"],
        confidence=analysis["confidence"],
        incident_id=analysis["incident_id"]
    )

    db.add(new_complaint)
    db.commit()
    db.refresh(new_complaint)

    return {
        "complaint": new_complaint,
        "duplicate_found": analysis["duplicate_found"],
        "possible_duplicates": analysis["possible_duplicates"]
    }

def get_student_complaints(db: Session, student_id: int):
    return (
        db.query(models.Complaint)
        .filter(models.Complaint.student_id == student_id)
        .order_by(models.Complaint.created_at.desc())
        .all()
    )


def get_all_complaints(db: Session):
    return (
        db.query(models.Complaint)
        .order_by(models.Complaint.created_at.desc())
        .all()
    )


def get_complaint_by_id(db: Session, complaint_id: int):
    return (
        db.query(models.Complaint)
        .filter(models.Complaint.id == complaint_id)
        .first()
    )

def update_complaint_status(
    db: Session,
    complaint_id: int,
    new_status: str,
    remarks: str | None,
    updated_by: int | None
):
    if new_status not in ALLOWED_STATUSES:
        raise ValueError("Invalid complaint status")

    complaint = get_complaint_by_id(db, complaint_id)

    if not complaint:
        return None

    old_status = complaint.status

    complaint.status = new_status

    update_record = models.ComplaintUpdate(
        complaint_id=complaint_id,
        old_status=old_status,
        new_status=new_status,
        remarks=remarks,
        updated_by=updated_by
    )

    db.add(update_record)
    db.commit()
    db.refresh(complaint)

    return complaint