from datetime import datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app import models
from app.auth_utils import get_current_admin, get_current_student, get_current_user
from app.database import get_db
from app.schemas.study_materials import StudyMaterialReportCreate, StudyMaterialReportResponse, StudyMaterialResponse

router = APIRouter(prefix="/study-materials", tags=["Study Materials"])
admin_router = APIRouter(
    prefix="/admin/study-materials",
    tags=["Admin Study Materials"],
    dependencies=[Depends(get_current_admin)],
)

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "study_materials"
MAX_PDF_SIZE = 20 * 1024 * 1024
MATERIAL_TYPES = {"notes", "study_guide", "practice_questions", "reference", "other"}


def _material_response(db: Session, material: models.StudyMaterial, student: models.User) -> StudyMaterialResponse:
    helpful_count = db.query(func.count(models.StudyMaterialVote.id)).filter_by(material_id=material.id).scalar() or 0
    is_helpful = db.query(models.StudyMaterialVote.id).filter_by(material_id=material.id, student_id=student.id).first() is not None
    is_bookmarked = db.query(models.StudyMaterialBookmark.id).filter_by(material_id=material.id, student_id=student.id).first() is not None
    return StudyMaterialResponse(
        id=material.id,
        uploader_id=material.uploader_id,
        uploader_name=material.uploader.name if material.uploader else "Campus student",
        title=material.title,
        description=material.description,
        course=material.course,
        semester=material.semester,
        subject=material.subject,
        material_type=material.material_type,
        original_filename=material.original_filename,
        size_bytes=material.size_bytes,
        status=material.status,
        helpful_count=helpful_count,
        is_helpful=is_helpful,
        is_bookmarked=is_bookmarked,
        is_owner=material.uploader_id == student.id,
        created_at=material.created_at,
        updated_at=material.updated_at,
    )


def _get_material(db: Session, material_id: int, user: models.User):
    material = db.query(models.StudyMaterial).options(joinedload(models.StudyMaterial.uploader)).filter_by(id=material_id).first()
    if not material or (material.status != "active" and material.uploader_id != user.id and user.role != "admin"):
        raise HTTPException(status_code=404, detail="Study material not found.")
    return material


@router.get("", response_model=list[StudyMaterialResponse])
def browse_materials(
    search: str | None = None,
    course: str | None = None,
    semester: str | None = None,
    subject: str | None = None,
    material_type: str | None = Query(default=None, pattern="^(notes|study_guide|practice_questions|reference|other)$"),
    sort: str = Query(default="newest", pattern="^(newest|helpful)$"),
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    query = db.query(models.StudyMaterial).options(joinedload(models.StudyMaterial.uploader)).filter_by(status="active")
    if search and search.strip():
        needle = f"%{search.strip()}%"
        query = query.filter(or_(
            models.StudyMaterial.title.ilike(needle),
            models.StudyMaterial.description.ilike(needle),
            models.StudyMaterial.subject.ilike(needle),
        ))
    for field, value in ((models.StudyMaterial.course, course), (models.StudyMaterial.semester, semester),
                         (models.StudyMaterial.subject, subject), (models.StudyMaterial.material_type, material_type)):
        if value and value.strip():
            query = query.filter(field.ilike(value.strip()))
    if sort == "helpful":
        votes = db.query(models.StudyMaterialVote.material_id, func.count(models.StudyMaterialVote.id).label("votes")).group_by(
            models.StudyMaterialVote.material_id
        ).subquery()
        query = query.outerjoin(votes, votes.c.material_id == models.StudyMaterial.id).order_by(
            votes.c.votes.desc().nullslast(), models.StudyMaterial.created_at.desc()
        )
    else:
        query = query.order_by(models.StudyMaterial.created_at.desc())
    return [_material_response(db, item, student) for item in query.limit(200).all()]


@router.get("/mine", response_model=list[StudyMaterialResponse])
def my_materials(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    materials = db.query(models.StudyMaterial).options(joinedload(models.StudyMaterial.uploader)).filter_by(
        uploader_id=student.id
    ).order_by(models.StudyMaterial.updated_at.desc()).all()
    return [_material_response(db, item, student) for item in materials]


@router.get("/saved", response_model=list[StudyMaterialResponse])
def saved_materials(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    materials = db.query(models.StudyMaterial).join(models.StudyMaterialBookmark).options(
        joinedload(models.StudyMaterial.uploader)
    ).filter(
        models.StudyMaterialBookmark.student_id == student.id,
        models.StudyMaterial.status == "active",
    ).order_by(models.StudyMaterialBookmark.created_at.desc()).all()
    return [_material_response(db, item, student) for item in materials]


@router.post("", response_model=StudyMaterialResponse, status_code=201)
def upload_material(
    title: str = Form(min_length=3, max_length=180),
    description: str = Form(min_length=10, max_length=5000),
    course: str = Form(min_length=2, max_length=120),
    semester: str = Form(min_length=1, max_length=40),
    subject: str = Form(min_length=2, max_length=120),
    material_type: str = Form(),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    if material_type not in MATERIAL_TYPES:
        raise HTTPException(status_code=422, detail="Choose a valid material type.")
    if Path(file.filename or "").suffix.lower() != ".pdf" or file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")
    content = file.file.read(MAX_PDF_SIZE + 1)
    if len(content) > MAX_PDF_SIZE:
        raise HTTPException(status_code=400, detail="PDF files must be 20 MB or smaller.")
    if not content.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid PDF.")
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{uuid4().hex}.pdf"
    (UPLOAD_DIR / stored_filename).write_bytes(content)
    material = models.StudyMaterial(
        uploader_id=student.id,
        title=title.strip(),
        description=description.strip(),
        course=course.strip(),
        semester=semester.strip(),
        subject=subject.strip(),
        material_type=material_type,
        original_filename=Path(file.filename or "study-material.pdf").name[:255],
        stored_filename=stored_filename,
        size_bytes=len(content),
    )
    db.add(material)
    try:
        db.commit()
        db.refresh(material)
    except Exception:
        db.rollback()
        (UPLOAD_DIR / stored_filename).unlink(missing_ok=True)
        raise
    material.uploader = student
    return _material_response(db, material, student)


@router.get("/{material_id}", response_model=StudyMaterialResponse)
def get_material(material_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    return _material_response(db, _get_material(db, material_id, student), student)


@router.get("/{material_id}/download")
def download_material(
    material_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role not in {"student", "admin"}:
        raise HTTPException(status_code=403, detail="Study library access is not allowed for this role.")
    material = _get_material(db, material_id, user)
    path = UPLOAD_DIR / material.stored_filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="PDF file not found.")
    return FileResponse(path, media_type="application/pdf", filename=material.original_filename)


@router.post("/{material_id}/helpful", status_code=204)
def mark_helpful(material_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    material = db.query(models.StudyMaterial).filter_by(id=material_id, status="active").first()
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")
    existing = db.query(models.StudyMaterialVote).filter_by(material_id=material_id, student_id=student.id).first()
    if not existing:
        db.add(models.StudyMaterialVote(material_id=material_id, student_id=student.id))
        db.commit()
    return Response(status_code=204)


@router.delete("/{material_id}/helpful", status_code=204)
def remove_helpful(material_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    db.query(models.StudyMaterialVote).filter_by(material_id=material_id, student_id=student.id).delete()
    db.commit()
    return Response(status_code=204)


@router.post("/{material_id}/bookmark", status_code=204)
def bookmark_material(material_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    material = db.query(models.StudyMaterial).filter_by(id=material_id, status="active").first()
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")
    existing = db.query(models.StudyMaterialBookmark).filter_by(material_id=material_id, student_id=student.id).first()
    if not existing:
        db.add(models.StudyMaterialBookmark(material_id=material_id, student_id=student.id))
        db.commit()
    return Response(status_code=204)


@router.delete("/{material_id}/bookmark", status_code=204)
def remove_bookmark(material_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    db.query(models.StudyMaterialBookmark).filter_by(material_id=material_id, student_id=student.id).delete()
    db.commit()
    return Response(status_code=204)


@router.delete("/{material_id}", status_code=204)
def remove_my_material(material_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    material = db.query(models.StudyMaterial).filter_by(id=material_id, uploader_id=student.id).first()
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")
    material.status = "removed"
    material.updated_at = datetime.utcnow()
    db.commit()
    return Response(status_code=204)


@router.post("/{material_id}/reports", status_code=201)
def report_material(
    material_id: int,
    payload: StudyMaterialReportCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    material = db.query(models.StudyMaterial).filter_by(id=material_id, status="active").first()
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")
    if material.uploader_id == student.id:
        raise HTTPException(status_code=400, detail="You cannot report your own upload.")
    if db.query(models.StudyMaterialReport.id).filter_by(material_id=material_id, reporter_id=student.id).first():
        raise HTTPException(status_code=409, detail="You have already reported this material.")
    db.add(models.StudyMaterialReport(
        material_id=material_id,
        reporter_id=student.id,
        reason=payload.reason,
        details=payload.details.strip() if payload.details else None,
    ))
    db.commit()
    return {"success": True, "message": "Report sent to campus moderators."}


@admin_router.get("", response_model=list[StudyMaterialResponse])
def admin_materials(
    status: str = Query(default="active", pattern="^(active|hidden|removed|all)$"),
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    query = db.query(models.StudyMaterial).options(joinedload(models.StudyMaterial.uploader))
    if status != "all":
        query = query.filter_by(status=status)
    materials = query.order_by(models.StudyMaterial.created_at.desc()).limit(300).all()
    return [_material_response(db, item, admin) for item in materials]


@admin_router.patch("/{material_id}/status")
def admin_set_material_status(
    material_id: int,
    status: str = Query(pattern="^(active|hidden)$"),
    db: Session = Depends(get_db),
):
    material = db.query(models.StudyMaterial).filter_by(id=material_id).first()
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")
    material.status = status
    material.updated_at = datetime.utcnow()
    db.commit()
    return {"success": True, "status": status}


@admin_router.get("/reports", response_model=list[StudyMaterialReportResponse])
def admin_reports(
    status: str = Query(default="open", pattern="^(open|reviewed|dismissed|all)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.StudyMaterialReport).join(models.StudyMaterial).options(
        joinedload(models.StudyMaterialReport.reporter), joinedload(models.StudyMaterialReport.material)
    )
    if status != "all":
        query = query.filter(models.StudyMaterialReport.status == status)
    reports = query.order_by(models.StudyMaterialReport.created_at.desc()).limit(300).all()
    return [StudyMaterialReportResponse(
        id=item.id, material_id=item.material_id, material_title=item.material.title,
        material_status=item.material.status, reporter_name=item.reporter.name,
        reason=item.reason, details=item.details, status=item.status, created_at=item.created_at,
    ) for item in reports]


@admin_router.patch("/reports/{report_id}")
def admin_review_report(
    report_id: int,
    status: str = Query(pattern="^(reviewed|dismissed)$"),
    db: Session = Depends(get_db),
):
    report = db.query(models.StudyMaterialReport).filter_by(id=report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    report.status = status
    report.reviewed_at = datetime.utcnow()
    db.commit()
    return {"success": True, "status": status}
