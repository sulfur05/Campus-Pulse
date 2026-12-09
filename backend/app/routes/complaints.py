from datetime import datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.schemas.complaint import ComplaintSubmissionResponse

from app.database import get_db
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintStatusUpdate,
    CommentCreate,
    CommentResponse,
    StatusHistoryResponse,
    AttachmentResponse,
    NotificationResponse,
)
from app.services import complaint_service
from app.auth_utils import get_current_admin, get_current_student, get_optional_current_user
from app import models

router = APIRouter(
    prefix="/complaints",
    tags=["Complaints"]
)

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
MAX_ATTACHMENT_SIZE = 8 * 1024 * 1024
MAX_ATTACHMENTS_PER_REQUEST = 5
ALLOWED_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}


def _complaint_for_user(db: Session, complaint_id: int, user: models.User):
    complaint = complaint_service.get_complaint_by_id(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    if user.role == "student" and complaint.student_id != user.id:
        raise HTTPException(status_code=403, detail="You can only access your own complaints.")
    if user.role not in {"admin", "student"}:
        raise HTTPException(status_code=403, detail="Complaint access is not allowed for this role.")
    return complaint


@router.get("/notifications", response_model=list[NotificationResponse])
def get_notifications(
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    return db.query(models.StudentNotification).filter_by(user_id=student.id).order_by(models.StudentNotification.created_at.desc()).limit(100).all()


@router.post("/notifications/{notification_id}/read", status_code=204)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    notification = db.query(models.StudentNotification).filter_by(id=notification_id, user_id=student.id).first()
    if notification and not notification.read_at:
        notification.read_at = datetime.utcnow()
        db.commit()


# Submit a complaint
@router.post("/", response_model=ComplaintSubmissionResponse)
def create_complaint(
    complaint_data: ComplaintCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    return complaint_service.create_complaint(
        db, complaint_data, student.id
)


# Get all complaints
@router.get("/", response_model=list[ComplaintResponse], dependencies=[Depends(get_current_admin)])
def get_all_complaints(db: Session = Depends(get_db)):
    return complaint_service.get_all_complaints(db)


# Get complaints submitted by a student
@router.get("/student/{student_id}", response_model=list[ComplaintResponse])
def get_student_complaints(
    student_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    if student.id != student_id:
        raise HTTPException(status_code=403, detail="You can only view your own complaints.")
    return complaint_service.get_student_complaints(db, student_id)


# Get a specific complaint
@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(
    complaint_id: int,
    db: Session = Depends(get_db),
    user: models.User | None = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    complaint = complaint_service.get_complaint_by_id(
        db, complaint_id
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    if user.role == "student" and complaint.student_id != user.id:
        raise HTTPException(status_code=403, detail="You can only view your own complaints.")
    if user.role not in {"admin", "student"}:
        raise HTTPException(status_code=403, detail="Complaint access is not allowed for this role.")

    return complaint


# Update complaint status
@router.patch("/{complaint_id}/status", response_model=ComplaintResponse)
def update_complaint_status(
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
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    return complaint


@router.get("/{complaint_id}/history", response_model=list[StatusHistoryResponse])
def get_status_history(
    complaint_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    complaint = _complaint_for_user(db, complaint_id, user)
    updates = db.query(models.ComplaintUpdate).filter_by(complaint_id=complaint.id).order_by(models.ComplaintUpdate.created_at.desc()).all()
    if not updates:
        return [StatusHistoryResponse(
            id=0,
            complaint_id=complaint.id,
            old_status=None,
            new_status=complaint.status,
            remarks="Complaint received",
            updated_by=complaint.student_id,
            updater_name=complaint.student.name,
            created_at=complaint.created_at,
        )]
    return [
        StatusHistoryResponse(
            id=update.id,
            complaint_id=update.complaint_id,
            old_status=update.old_status,
            new_status=update.new_status,
            remarks=update.remarks,
            updated_by=update.updated_by,
            updater_name=update.updater.name if update.updater else None,
            created_at=update.created_at,
        )
        for update in updates
    ]


@router.get("/{complaint_id}/comments", response_model=list[CommentResponse])
def get_comments(
    complaint_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    complaint = _complaint_for_user(db, complaint_id, user)
    comments = db.query(models.ComplaintComment, models.User).join(
        models.User, models.User.id == models.ComplaintComment.author_id
    ).filter(models.ComplaintComment.complaint_id == complaint.id).order_by(models.ComplaintComment.created_at.asc()).all()
    return [
        CommentResponse(
            id=comment.id,
            complaint_id=comment.complaint_id,
            author_id=comment.author_id,
            author_name=author.name,
            author_role=author.role,
            body=comment.body,
            created_at=comment.created_at,
        )
        for comment, author in comments
    ]


@router.post("/{complaint_id}/comments", response_model=CommentResponse, status_code=201)
def add_comment(
    complaint_id: int,
    payload: CommentCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    complaint = _complaint_for_user(db, complaint_id, user)
    comment = models.ComplaintComment(
        complaint_id=complaint.id,
        author_id=user.id,
        body=payload.body.strip(),
    )
    if not comment.body:
        raise HTTPException(status_code=400, detail="Comment cannot be empty.")
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return CommentResponse(
        id=comment.id,
        complaint_id=comment.complaint_id,
        author_id=comment.author_id,
        author_name=user.name,
        author_role=user.role,
        body=comment.body,
        created_at=comment.created_at,
    )


@router.get("/{complaint_id}/attachments", response_model=list[AttachmentResponse])
def get_attachments(
    complaint_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    complaint = _complaint_for_user(db, complaint_id, user)
    return db.query(models.ComplaintAttachment).filter_by(complaint_id=complaint.id).order_by(models.ComplaintAttachment.created_at.asc()).all()


@router.post("/{complaint_id}/attachments", response_model=list[AttachmentResponse], status_code=201)
async def upload_attachments(
    complaint_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    complaint = _complaint_for_user(db, complaint_id, user)
    if not files or len(files) > MAX_ATTACHMENTS_PER_REQUEST:
        raise HTTPException(status_code=400, detail="Upload between 1 and 5 files at a time.")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    saved_paths = []
    attachments = []
    try:
        for upload in files:
            original_filename = Path(upload.filename or "attachment").name[:255]
            suffix = Path(original_filename).suffix.lower()
            expected_type = ALLOWED_TYPES.get(suffix)
            if not expected_type or upload.content_type != expected_type:
                raise HTTPException(status_code=400, detail="Only PDF, PNG, JPG, and WEBP files are allowed.")
            content = await upload.read(MAX_ATTACHMENT_SIZE + 1)
            if len(content) > MAX_ATTACHMENT_SIZE:
                raise HTTPException(status_code=413, detail="Each attachment must be 8 MB or smaller.")
            stored_filename = f"{uuid4().hex}{suffix}"
            file_path = UPLOAD_DIR / stored_filename
            file_path.write_bytes(content)
            saved_paths.append(file_path)
            attachments.append(models.ComplaintAttachment(
                complaint_id=complaint.id,
                uploader_id=user.id,
                original_filename=original_filename,
                stored_filename=stored_filename,
                content_type=expected_type,
                size_bytes=len(content),
            ))
        db.add_all(attachments)
        db.commit()
        for attachment in attachments:
            db.refresh(attachment)
        return attachments
    except Exception:
        db.rollback()
        for file_path in saved_paths:
            file_path.unlink(missing_ok=True)
        raise


@router.get("/{complaint_id}/attachments/{attachment_id}/download")
def download_attachment(
    complaint_id: int,
    attachment_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_optional_current_user),
):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    _complaint_for_user(db, complaint_id, user)
    attachment = db.query(models.ComplaintAttachment).filter_by(id=attachment_id, complaint_id=complaint_id).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found.")
    path = UPLOAD_DIR / attachment.stored_filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Attachment file is missing.")
    return FileResponse(
        path,
        media_type=attachment.content_type,
        filename=attachment.original_filename,
        headers={"Cache-Control": "private, no-store"},
    )
