import logging

from sqlalchemy.orm import Session
from app import models
from app.schemas.complaint import ComplaintCreate
from app.services.classification_service import analyze_new_complaint
from app.services.email_service import send_email

logger = logging.getLogger(__name__)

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
    db.flush()
    db.add(models.ComplaintUpdate(
        complaint_id=new_complaint.id,
        old_status=None,
        new_status=new_complaint.status,
        remarks="Complaint submitted",
        updated_by=student_id,
    ))
    for possible_duplicate in analysis["possible_duplicates"]:
        matched_id = possible_duplicate.get("complaint_id")
        if matched_id and int(matched_id) != new_complaint.id:
            db.add(models.DuplicateReview(
                complaint_id=new_complaint.id,
                matched_complaint_id=int(matched_id),
                similarity=float(possible_duplicate["similarity"]),
            ))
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

    if old_status == new_status and not (remarks and remarks.strip()):
        return complaint

    complaint.status = new_status

    update_record = models.ComplaintUpdate(
        complaint_id=complaint_id,
        old_status=old_status,
        new_status=new_status,
        remarks=remarks,
        updated_by=updated_by
    )

    db.add(update_record)
    if old_status != new_status:
        notification = models.StudentNotification(
            user_id=complaint.student_id,
            complaint_id=complaint_id,
            title=f"Complaint #{complaint_id} status updated",
            message=f"Your complaint status changed from {old_status} to {new_status}.",
        )
        db.add(notification)
    db.commit()
    db.refresh(complaint)

    if old_status != new_status:
        student = db.query(models.User).filter_by(id=complaint.student_id).first()
        if student:
            try:
                send_email(
                    student.email,
                    f"CampusPulse complaint #{complaint_id}: {new_status}",
                    f"The status of your complaint, ‘{complaint.title}’, changed from {old_status} to {new_status}.",
                )
            except Exception:
                logger.exception("Could not send complaint status email for complaint %s", complaint_id)

    return complaint
