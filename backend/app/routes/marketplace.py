from datetime import datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app import models
from app.auth_utils import get_current_admin, get_current_student, get_current_user
from app.database import get_db
from app.schemas.marketplace import (
    ContactCreate,
    ContactDecision,
    ContactRequestResponse,
    ListingCreate,
    ListingImageResponse,
    ListingResponse,
    ListingUpdate,
    ReportCreate,
    ReportResponse,
)

router = APIRouter(prefix="/marketplace", tags=["Marketplace"])
admin_router = APIRouter(
    prefix="/admin/marketplace",
    tags=["Admin Marketplace"],
    dependencies=[Depends(get_current_admin)],
)

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "marketplace"
MAX_IMAGES = 5
MAX_IMAGE_SIZE = 5 * 1024 * 1024
IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def _image_response(image: models.MarketplaceImage) -> ListingImageResponse:
    return ListingImageResponse(id=image.id, url=f"/marketplace/{image.listing_id}/images/{image.id}")


def _listing_response(listing: models.MarketplaceListing, viewer_id: int | None = None) -> ListingResponse:
    return ListingResponse(
        id=listing.id,
        owner_id=listing.owner_id,
        seller_name=("You" if viewer_id == listing.owner_id else "Campus student"),
        title=listing.title,
        description=listing.description,
        category=listing.category,
        listing_type=listing.listing_type,
        price=listing.price,
        condition=listing.condition,
        pickup_location=listing.pickup_location,
        status=listing.status,
        images=[_image_response(image) for image in listing.images],
        created_at=listing.created_at,
        updated_at=listing.updated_at,
        is_owner=viewer_id == listing.owner_id,
    )


def _get_listing(db: Session, listing_id: int, student: models.User, allow_hidden: bool = False):
    listing = db.query(models.MarketplaceListing).options(
        joinedload(models.MarketplaceListing.owner),
        joinedload(models.MarketplaceListing.images),
    ).filter_by(id=listing_id).first()
    if not listing or (listing.status != "active" and listing.owner_id != student.id and not allow_hidden):
        raise HTTPException(status_code=404, detail="Listing not found.")
    return listing


def _contact_response(request: models.MarketplaceContactRequest, viewer_id: int) -> ContactRequestResponse:
    accepted = request.status == "accepted"
    viewer_is_buyer = request.buyer_id == viewer_id
    other_user = request.listing.owner if viewer_is_buyer else request.buyer
    return ContactRequestResponse(
        id=request.id,
        listing_id=request.listing_id,
        listing_title=request.listing.title,
        message=request.message,
        status=request.status,
        created_at=request.created_at,
        counterparty_name=other_user.name if accepted else None,
        counterparty_email=other_user.email if accepted else None,
    )


@router.get("", response_model=list[ListingResponse])
def browse_listings(
    search: str | None = None,
    category: str | None = None,
    listing_type: str | None = Query(default=None, pattern="^(sale|free|exchange)$"),
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    sort: str = Query(default="newest", pattern="^(newest|price_low|price_high)$"),
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    query = db.query(models.MarketplaceListing).options(
        joinedload(models.MarketplaceListing.owner), joinedload(models.MarketplaceListing.images)
    ).filter_by(status="active")
    if search and search.strip():
        needle = f"%{search.strip()}%"
        query = query.filter(or_(models.MarketplaceListing.title.ilike(needle), models.MarketplaceListing.description.ilike(needle)))
    if category and category.strip():
        query = query.filter(models.MarketplaceListing.category.ilike(category.strip()))
    if listing_type:
        query = query.filter_by(listing_type=listing_type)
    if min_price is not None:
        query = query.filter(models.MarketplaceListing.price >= min_price)
    if max_price is not None:
        query = query.filter(models.MarketplaceListing.price <= max_price)
    if sort == "price_low":
        query = query.order_by(models.MarketplaceListing.price.asc().nullslast())
    elif sort == "price_high":
        query = query.order_by(models.MarketplaceListing.price.desc().nullslast())
    else:
        query = query.order_by(models.MarketplaceListing.created_at.desc())
    return [_listing_response(item, student.id) for item in query.limit(100).all()]


@router.get("/mine", response_model=list[ListingResponse])
def my_listings(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    listings = db.query(models.MarketplaceListing).options(
        joinedload(models.MarketplaceListing.owner), joinedload(models.MarketplaceListing.images)
    ).filter_by(owner_id=student.id).order_by(models.MarketplaceListing.updated_at.desc()).all()
    return [_listing_response(item, student.id) for item in listings]


@router.get("/contact-requests/inbox", response_model=list[ContactRequestResponse])
def contact_inbox(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    requests = db.query(models.MarketplaceContactRequest).join(models.MarketplaceListing).options(
        joinedload(models.MarketplaceContactRequest.listing).joinedload(models.MarketplaceListing.owner),
        joinedload(models.MarketplaceContactRequest.buyer),
    ).filter(models.MarketplaceListing.owner_id == student.id).order_by(
        models.MarketplaceContactRequest.created_at.desc()
    ).all()
    return [_contact_response(item, student.id) for item in requests]


@router.get("/contact-requests/sent", response_model=list[ContactRequestResponse])
def sent_contact_requests(db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    requests = db.query(models.MarketplaceContactRequest).options(
        joinedload(models.MarketplaceContactRequest.listing).joinedload(models.MarketplaceListing.owner),
        joinedload(models.MarketplaceContactRequest.buyer),
    ).filter_by(buyer_id=student.id).order_by(models.MarketplaceContactRequest.created_at.desc()).all()
    return [_contact_response(item, student.id) for item in requests]


@router.post("", response_model=ListingResponse, status_code=201)
def create_listing(
    payload: ListingCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    values = payload.model_dump()
    for field in ("title", "description", "category"):
        values[field] = values[field].strip()
    if values.get("pickup_location"):
        values["pickup_location"] = values["pickup_location"].strip() or None
    listing = models.MarketplaceListing(owner_id=student.id, **values)
    db.add(listing)
    db.commit()
    listing = db.query(models.MarketplaceListing).options(
        joinedload(models.MarketplaceListing.owner), joinedload(models.MarketplaceListing.images)
    ).filter_by(id=listing.id).first()
    return _listing_response(listing, student.id)


@router.get("/{listing_id}", response_model=ListingResponse)
def get_listing(listing_id: int, db: Session = Depends(get_db), student: models.User = Depends(get_current_student)):
    return _listing_response(_get_listing(db, listing_id, student), student.id)


@router.put("/{listing_id}", response_model=ListingResponse)
def update_listing(
    listing_id: int,
    payload: ListingUpdate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    listing = db.query(models.MarketplaceListing).filter_by(id=listing_id, owner_id=student.id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    values = payload.model_dump()
    for field in ("title", "description", "category"):
        values[field] = values[field].strip()
    for field, value in values.items():
        setattr(listing, field, value)
    listing.updated_at = datetime.utcnow()
    db.commit()
    return _listing_response(_get_listing(db, listing_id, student, allow_hidden=True), student.id)


@router.post("/{listing_id}/images", response_model=list[ListingImageResponse], status_code=201)
def upload_listing_images(
    listing_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    listing = db.query(models.MarketplaceListing).filter_by(id=listing_id, owner_id=student.id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if len(files) > MAX_IMAGES or len(listing.images) + len(files) > MAX_IMAGES:
        raise HTTPException(status_code=400, detail=f"A listing can have at most {MAX_IMAGES} photos.")
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    saved = []
    for upload in files:
        extension = IMAGE_TYPES.get(upload.content_type or "")
        if not extension:
            raise HTTPException(status_code=400, detail="Photos must be JPEG, PNG, or WebP images.")
        content = upload.file.read(MAX_IMAGE_SIZE + 1)
        if not content or len(content) > MAX_IMAGE_SIZE:
            raise HTTPException(status_code=400, detail="Each photo must be smaller than 5 MB.")
        valid_signature = (
            (extension == ".jpg" and content.startswith(b"\xff\xd8\xff"))
            or (extension == ".png" and content.startswith(b"\x89PNG\r\n\x1a\n"))
            or (extension == ".webp" and len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP")
        )
        if not valid_signature:
            raise HTTPException(status_code=400, detail="The uploaded file does not match its image type.")
        stored = f"{uuid4().hex}{extension}"
        (UPLOAD_DIR / stored).write_bytes(content)
        image = models.MarketplaceImage(
            listing_id=listing.id,
            stored_filename=stored,
            content_type=upload.content_type,
            size_bytes=len(content),
        )
        db.add(image)
        saved.append(image)
    db.commit()
    for image in saved:
        db.refresh(image)
    return [_image_response(image) for image in saved]


@router.delete("/{listing_id}/images/{image_id}", status_code=204)
def delete_listing_image(
    listing_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    image = db.query(models.MarketplaceImage).join(models.MarketplaceListing).filter(
        models.MarketplaceImage.id == image_id,
        models.MarketplaceImage.listing_id == listing_id,
        models.MarketplaceListing.owner_id == student.id,
    ).first()
    if image:
        path = UPLOAD_DIR / image.stored_filename
        db.delete(image)
        db.commit()
        path.unlink(missing_ok=True)
    return Response(status_code=204)


@router.get("/{listing_id}/images/{image_id}")
def get_listing_image(
    listing_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role not in {"student", "admin"}:
        raise HTTPException(status_code=403, detail="Marketplace access is not allowed for this role.")
    listing = _get_listing(db, listing_id, user, allow_hidden=user.role == "admin")
    image = db.query(models.MarketplaceImage).filter_by(id=image_id, listing_id=listing.id).first()
    if not image:
        raise HTTPException(status_code=404, detail="Photo not found.")
    path = UPLOAD_DIR / image.stored_filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Photo not found.")
    return FileResponse(path, media_type=image.content_type)


@router.post("/{listing_id}/contact", response_model=ContactRequestResponse, status_code=201)
def send_contact_request(
    listing_id: int,
    payload: ContactCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    listing = db.query(models.MarketplaceListing).options(joinedload(models.MarketplaceListing.owner)).filter_by(
        id=listing_id, status="active"
    ).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if listing.owner_id == student.id:
        raise HTTPException(status_code=400, detail="You cannot contact yourself about your listing.")
    existing = db.query(models.MarketplaceContactRequest).filter_by(listing_id=listing.id, buyer_id=student.id).first()
    if existing and existing.status != "declined":
        raise HTTPException(status_code=409, detail="You already contacted the seller about this listing.")
    if existing:
        existing.message = payload.message.strip()
        existing.status = "pending"
        existing.created_at = datetime.utcnow()
        request = existing
    else:
        request = models.MarketplaceContactRequest(listing_id=listing.id, buyer_id=student.id, message=payload.message.strip())
        db.add(request)
    db.commit()
    db.refresh(request)
    request.listing = listing
    request.buyer = student
    return _contact_response(request, student.id)


@router.patch("/contact-requests/{request_id}", response_model=ContactRequestResponse)
def decide_contact_request(
    request_id: int,
    payload: ContactDecision,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    request = db.query(models.MarketplaceContactRequest).join(models.MarketplaceListing).options(
        joinedload(models.MarketplaceContactRequest.listing).joinedload(models.MarketplaceListing.owner),
        joinedload(models.MarketplaceContactRequest.buyer),
    ).filter(
        models.MarketplaceContactRequest.id == request_id,
        models.MarketplaceListing.owner_id == student.id,
    ).first()
    if not request:
        raise HTTPException(status_code=404, detail="Contact request not found.")
    if request.status != "pending":
        raise HTTPException(status_code=409, detail="This request has already been answered.")
    request.status = payload.status
    request.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(request)
    return _contact_response(request, student.id)


@router.post("/{listing_id}/reports", status_code=201)
def report_listing(
    listing_id: int,
    payload: ReportCreate,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    listing = db.query(models.MarketplaceListing).filter_by(id=listing_id, status="active").first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if listing.owner_id == student.id:
        raise HTTPException(status_code=400, detail="You cannot report your own listing.")
    if db.query(models.MarketplaceReport.id).filter_by(listing_id=listing_id, reporter_id=student.id).first():
        raise HTTPException(status_code=409, detail="You have already reported this listing.")
    report = models.MarketplaceReport(
        listing_id=listing_id,
        reporter_id=student.id,
        reason=payload.reason,
        details=payload.details.strip() if payload.details else None,
    )
    db.add(report)
    db.commit()
    return {"success": True, "message": "Report sent to campus moderators."}


@admin_router.get("/listings", response_model=list[ListingResponse])
def admin_listings(
    status: str = Query(default="active", pattern="^(active|sold|given_away|withdrawn|hidden|all)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.MarketplaceListing).options(
        joinedload(models.MarketplaceListing.owner), joinedload(models.MarketplaceListing.images)
    )
    if status != "all":
        query = query.filter_by(status=status)
    return [_listing_response(item) for item in query.order_by(models.MarketplaceListing.created_at.desc()).limit(300).all()]


@admin_router.patch("/listings/{listing_id}/status")
def admin_set_listing_status(
    listing_id: int,
    status: str = Query(pattern="^(active|hidden)$"),
    db: Session = Depends(get_db),
):
    listing = db.query(models.MarketplaceListing).filter_by(id=listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    listing.status = status
    listing.updated_at = datetime.utcnow()
    db.commit()
    return {"success": True, "status": status}


@admin_router.get("/reports", response_model=list[ReportResponse])
def admin_reports(
    status: str = Query(default="open", pattern="^(open|reviewed|dismissed|all)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.MarketplaceReport).options(
        joinedload(models.MarketplaceReport.listing), joinedload(models.MarketplaceReport.reporter)
    )
    if status != "all":
        query = query.filter_by(status=status)
    reports = query.order_by(models.MarketplaceReport.created_at.desc()).limit(300).all()
    return [ReportResponse(
        id=report.id,
        listing_id=report.listing_id,
        listing_title=report.listing.title,
        listing_status=report.listing.status,
        reporter_name=report.reporter.name,
        reason=report.reason,
        details=report.details,
        status=report.status,
        created_at=report.created_at,
    ) for report in reports]


@admin_router.patch("/reports/{report_id}")
def admin_review_report(
    report_id: int,
    status: str = Query(pattern="^(reviewed|dismissed)$"),
    db: Session = Depends(get_db),
):
    report = db.query(models.MarketplaceReport).filter_by(id=report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    report.status = status
    report.reviewed_at = datetime.utcnow()
    db.commit()
    return {"success": True, "status": status}
