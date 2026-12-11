from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app import models
from app.auth_utils import get_current_admin, get_current_student, get_current_user
from app.database import get_db
from app.schemas.lost_found import (
    LostFoundClaimCreate,
    LostFoundClaimDecision,
    LostFoundClaimResponse,
    LostFoundImageResponse,
    LostFoundPostCreate,
    LostFoundPostResponse,
    LostFoundPostUpdate,
    LostFoundReportCreate,
    LostFoundReportResponse,
)

router = APIRouter(prefix="/lost-found", tags=["Lost and Found"])
admin_router = APIRouter(
    prefix="/admin/lost-found",
    tags=["Admin Lost and Found"],
    dependencies=[Depends(get_current_admin)],
)

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "lost_found"
MAX_IMAGES = 5
MAX_IMAGE_SIZE = 5 * 1024 * 1024
IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def _image_response(image: models.LostFoundImage) -> LostFoundImageResponse:
    return LostFoundImageResponse(id=image.id, url=f"/lost-found/{image.post_id}/images/{image.id}")


def _post_response(post: models.LostFoundPost, viewer: models.User) -> LostFoundPostResponse:
    is_owner = post.author_id == viewer.id
    return LostFoundPostResponse(
        id=post.id,
        author_id=post.author_id,
        author_name="You" if is_owner else "Campus student",
        post_type=post.post_type,
        title=post.title,
        description=post.description,
        category=post.category,
        location=post.location,
        incident_date=post.incident_date,
        verification_details=post.verification_details if is_owner else None,
        status=post.status,
        images=[_image_response(image) for image in post.images],
        created_at=post.created_at,
        updated_at=post.updated_at,
        is_owner=is_owner,
    )


def _get_post(db: Session, post_id: int, viewer: models.User, allow_hidden: bool = False):
    post = db.query(models.LostFoundPost).options(
        joinedload(models.LostFoundPost.author), joinedload(models.LostFoundPost.images)
    ).filter_by(id=post_id).first()
    if not post or (post.status not in {"open", "resolved"} and post.author_id != viewer.id and not allow_hidden):
        raise HTTPException(status_code=404, detail="Post not found.")
    return post


def _claim_response(claim: models.LostFoundClaim, viewer_id: int) -> LostFoundClaimResponse:
    is_claimant = claim.claimant_id == viewer_id
    other = claim.post.author if is_claimant else claim.claimant
    accepted = claim.status == "accepted"
    return LostFoundClaimResponse(
        id=claim.id,
        post_id=claim.post_id,
        post_title=claim.post.title,
        post_type=claim.post.post_type,
        message=claim.message,
        status=claim.status,
        created_at=claim.created_at,
        counterparty_name=other.name if accepted else None,
        counterparty_email=other.email if accepted else None,
        verification_details=claim.post.verification_details if accepted and is_claimant else None,
    )


@router.get("", response_model=list[LostFoundPostResponse])
def browse_posts(
    post_type: str | None = Query(default=None, pattern="^(lost|found)$"),
    category: str | None = None,
    location: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    query = db.query(models.LostFoundPost).options(
        joinedload(models.LostFoundPost.author), joinedload(models.LostFoundPost.images)
    ).filter_by(status="open")
    if post_type:
        query = query.filter_by(post_type=post_type)
    if category and category.strip():
        query = query.filter(models.LostFoundPost.category.ilike(category.strip()))
    if location and location.strip():
        query = query.filter(models.LostFoundPost.location.ilike(f"%{location.strip()}%"))
    if search and search.strip():
        needle = f"%{search.strip()}%"
        query = query.filter(or_(models.LostFoundPost.title.ilike(needle), models.LostFoundPost.description.ilike(needle)))
    if date_from:
        value = date_from.replace(tzinfo=None) if date_from.tzinfo is None else date_from.astimezone(timezone.utc).replace(tzinfo=None)
        query = query.filter(models.LostFoundPost.incident_date >= value)
    if date_to:
        value = date_to.replace(tzinfo=None) if date_to.tzinfo is None else date_to.astimezone(timezone.utc).replace(tzinfo=None)
        query = query.filter(models.LostFoundPost.incident_date < value + timedelta(days=1))
    posts = query.order_by(models.LostFoundPost.incident_date.desc()).limit(200).all()
    return [_post_response(post, student) for post in posts]


@router.get("/mine", response_model=list[LostFoundPostResponse])
def my_posts(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    posts = db.query(models.LostFoundPost).options(
        joinedload(models.LostFoundPost.author), joinedload(models.LostFoundPost.images)
    ).filter_by(author_id=student.id).order_by(models.LostFoundPost.updated_at.desc()).all()
    return [_post_response(post, student) for post in posts]


@router.get("/claims/inbox", response_model=list[LostFoundClaimResponse])
def claim_inbox(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    claims = db.query(models.LostFoundClaim).join(models.LostFoundPost).options(
        joinedload(models.LostFoundClaim.post).joinedload(models.LostFoundPost.author),
        joinedload(models.LostFoundClaim.claimant),
    ).filter(models.LostFoundPost.author_id == student.id).order_by(models.LostFoundClaim.created_at.desc()).all()
    return [_claim_response(claim, student.id) for claim in claims]


@router.get("/claims/sent", response_model=list[LostFoundClaimResponse])
def sent_claims(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    claims = db.query(models.LostFoundClaim).options(
        joinedload(models.LostFoundClaim.post).joinedload(models.LostFoundPost.author),
        joinedload(models.LostFoundClaim.claimant),
    ).filter_by(claimant_id=student.id).order_by(models.LostFoundClaim.created_at.desc()).all()
    return [_claim_response(claim, student.id) for claim in claims]


@router.post("", response_model=LostFoundPostResponse, status_code=201)
def create_post(
    payload: LostFoundPostCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    values = payload.model_dump()
    for field in ("title", "description", "category", "location"):
        values[field] = values[field].strip()
    values["verification_details"] = values["verification_details"].strip() if values["verification_details"] else None
    post = models.LostFoundPost(author_id=student.id, **values)
    db.add(post)
    db.commit()
    post = db.query(models.LostFoundPost).options(
        joinedload(models.LostFoundPost.author), joinedload(models.LostFoundPost.images)
    ).filter_by(id=post.id).first()
    return _post_response(post, student)


@router.get("/{post_id}", response_model=LostFoundPostResponse)
def get_post(post_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    return _post_response(_get_post(db, post_id, student), student)


@router.put("/{post_id}", response_model=LostFoundPostResponse)
def update_post(
    post_id: int,
    payload: LostFoundPostUpdate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    post = db.query(models.LostFoundPost).filter_by(id=post_id, author_id=student.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    values = payload.model_dump()
    for field in ("title", "description", "category", "location"):
        values[field] = values[field].strip()
    values["verification_details"] = values["verification_details"].strip() if values["verification_details"] else None
    for field, value in values.items():
        setattr(post, field, value)
    post.updated_at = datetime.utcnow()
    db.commit()
    return _post_response(_get_post(db, post_id, student, allow_hidden=True), student)


@router.post("/{post_id}/images", response_model=list[LostFoundImageResponse], status_code=201)
def upload_images(
    post_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    post = db.query(models.LostFoundPost).filter_by(id=post_id, author_id=student.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if len(files) > MAX_IMAGES or len(post.images) + len(files) > MAX_IMAGES:
        raise HTTPException(status_code=400, detail=f"A post can have at most {MAX_IMAGES} photos.")
    validated = []
    for upload in files:
        extension = IMAGE_TYPES.get(upload.content_type or "")
        if not extension:
            raise HTTPException(status_code=400, detail="Photos must be JPEG, PNG, or WebP images.")
        content = upload.file.read(MAX_IMAGE_SIZE + 1)
        valid_signature = (
            (extension == ".jpg" and content.startswith(b"\xff\xd8\xff"))
            or (extension == ".png" and content.startswith(b"\x89PNG\r\n\x1a\n"))
            or (extension == ".webp" and len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP")
        )
        if not content or len(content) > MAX_IMAGE_SIZE or not valid_signature:
            raise HTTPException(status_code=400, detail="Upload a valid photo smaller than 5 MB.")
        validated.append((upload, content, extension))
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    saved = []
    for upload, content, extension in validated:
        filename = f"{uuid4().hex}{extension}"
        (UPLOAD_DIR / filename).write_bytes(content)
        image = models.LostFoundImage(post_id=post.id, stored_filename=filename, content_type=upload.content_type, size_bytes=len(content))
        db.add(image)
        saved.append(image)
    db.commit()
    for image in saved:
        db.refresh(image)
    return [_image_response(image) for image in saved]


@router.delete("/{post_id}/images/{image_id}", status_code=204)
def delete_image(
    post_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    image = db.query(models.LostFoundImage).join(models.LostFoundPost).filter(
        models.LostFoundImage.id == image_id,
        models.LostFoundImage.post_id == post_id,
        models.LostFoundPost.author_id == student.id,
    ).first()
    if image:
        path = UPLOAD_DIR / image.stored_filename
        db.delete(image)
        db.commit()
        path.unlink(missing_ok=True)
    return Response(status_code=204)


@router.get("/{post_id}/images/{image_id}")
def get_image(
    post_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role not in {"student", "admin"}:
        raise HTTPException(status_code=403, detail="Lost and found access is not allowed for this role.")
    post = _get_post(db, post_id, user, allow_hidden=user.role == "admin")
    image = db.query(models.LostFoundImage).filter_by(id=image_id, post_id=post.id).first()
    path = UPLOAD_DIR / image.stored_filename if image else None
    if not path or not path.is_file():
        raise HTTPException(status_code=404, detail="Photo not found.")
    return FileResponse(path, media_type=image.content_type)


@router.post("/{post_id}/claims", response_model=LostFoundClaimResponse, status_code=201)
def submit_claim(
    post_id: int,
    payload: LostFoundClaimCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    post = db.query(models.LostFoundPost).options(joinedload(models.LostFoundPost.author)).filter_by(id=post_id, status="open").first()
    if not post:
        raise HTTPException(status_code=404, detail="Open post not found.")
    if post.author_id == student.id:
        raise HTTPException(status_code=400, detail="You cannot claim your own post.")
    existing = db.query(models.LostFoundClaim).filter_by(post_id=post.id, claimant_id=student.id).first()
    if existing and existing.status != "declined":
        raise HTTPException(status_code=409, detail="You already sent a claim for this post.")
    if existing:
        existing.message = payload.message.strip()
        existing.status = "pending"
        existing.created_at = datetime.utcnow()
        claim = existing
    else:
        claim = models.LostFoundClaim(post_id=post.id, claimant_id=student.id, message=payload.message.strip())
        db.add(claim)
    db.commit()
    db.refresh(claim)
    claim.post = post
    claim.claimant = student
    return _claim_response(claim, student.id)


@router.patch("/claims/{claim_id}", response_model=LostFoundClaimResponse)
def decide_claim(
    claim_id: int,
    payload: LostFoundClaimDecision,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    claim = db.query(models.LostFoundClaim).join(models.LostFoundPost).options(
        joinedload(models.LostFoundClaim.post).joinedload(models.LostFoundPost.author),
        joinedload(models.LostFoundClaim.claimant),
    ).filter(models.LostFoundClaim.id == claim_id, models.LostFoundPost.author_id == student.id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found.")
    if claim.status != "pending":
        raise HTTPException(status_code=409, detail="This claim has already been answered.")
    if claim.post.status != "open":
        raise HTTPException(status_code=409, detail="This post is no longer open for claims.")
    claim.status = payload.status
    claim.updated_at = datetime.utcnow()
    if payload.status == "accepted":
        claim.post.status = "resolved"
        claim.post.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(claim)
    return _claim_response(claim, student.id)


@router.post("/{post_id}/reports", status_code=201)
def report_post(
    post_id: int,
    payload: LostFoundReportCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    post = db.query(models.LostFoundPost).filter_by(id=post_id, status="open").first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id == student.id:
        raise HTTPException(status_code=400, detail="You cannot report your own post.")
    if db.query(models.LostFoundReport.id).filter_by(post_id=post_id, reporter_id=student.id).first():
        raise HTTPException(status_code=409, detail="You have already reported this post.")
    db.add(models.LostFoundReport(
        post_id=post_id, reporter_id=student.id, reason=payload.reason,
        details=payload.details.strip() if payload.details else None,
    ))
    db.commit()
    return {"success": True, "message": "Report sent to campus moderators."}


@admin_router.get("/posts", response_model=list[LostFoundPostResponse])
def admin_posts(
    status: str = Query(default="open", pattern="^(open|resolved|closed|hidden|all)$"),
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    query = db.query(models.LostFoundPost).options(
        joinedload(models.LostFoundPost.author), joinedload(models.LostFoundPost.images)
    )
    if status != "all":
        query = query.filter_by(status=status)
    posts = query.order_by(models.LostFoundPost.created_at.desc()).limit(300).all()
    return [_post_response(post, admin) for post in posts]


@admin_router.patch("/posts/{post_id}/status")
def admin_set_post_status(
    post_id: int,
    status: str = Query(pattern="^(open|hidden)$"),
    db: Session = Depends(get_db),
):
    post = db.query(models.LostFoundPost).filter_by(id=post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    post.status = status
    post.updated_at = datetime.utcnow()
    db.commit()
    return {"success": True, "status": status}


@admin_router.get("/reports", response_model=list[LostFoundReportResponse])
def admin_reports(
    status: str = Query(default="open", pattern="^(open|reviewed|dismissed|all)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.LostFoundReport).options(
        joinedload(models.LostFoundReport.post), joinedload(models.LostFoundReport.reporter)
    )
    if status != "all":
        query = query.filter_by(status=status)
    reports = query.order_by(models.LostFoundReport.created_at.desc()).limit(300).all()
    return [LostFoundReportResponse(
        id=item.id, post_id=item.post_id, post_title=item.post.title, post_status=item.post.status,
        reporter_name=item.reporter.name, reason=item.reason, details=item.details,
        status=item.status, created_at=item.created_at,
    ) for item in reports]


@admin_router.patch("/reports/{report_id}")
def admin_review_report(
    report_id: int,
    status: str = Query(pattern="^(reviewed|dismissed)$"),
    db: Session = Depends(get_db),
):
    report = db.query(models.LostFoundReport).filter_by(id=report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    report.status = status
    report.reviewed_at = datetime.utcnow()
    db.commit()
    return {"success": True, "status": status}
