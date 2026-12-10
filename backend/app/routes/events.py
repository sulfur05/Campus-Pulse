from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models
from app.auth_utils import get_current_admin, get_current_student
from app.database import get_db
from app.schemas.events import (
    EventCreate,
    EventNotificationResponse,
    EventResponse,
    EventUpdate,
    RSVPResponse,
)
from app.services.event_reminders import refresh_event_reminders, schedule_event_reminders

student_router = APIRouter(prefix="/events", tags=["Events"])
admin_router = APIRouter(
    prefix="/admin/events",
    tags=["Admin Events"],
    dependencies=[Depends(get_current_admin)],
)


def _event_response(db: Session, event: models.CampusEvent) -> EventResponse:
    count = db.query(func.count(models.EventRSVP.id)).filter_by(event_id=event.id).scalar() or 0
    return EventResponse.model_validate(event).model_copy(update={"rsvp_count": count})


def _utc_naive(value: datetime | None) -> datetime | None:
    if value is None or value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def _notify_rsvps(db: Session, event: models.CampusEvent, title: str, message: str) -> None:
    student_ids = db.query(models.EventRSVP.student_id).filter_by(event_id=event.id).all()
    for (student_id,) in student_ids:
        db.add(models.EventNotification(
            user_id=student_id,
            event_id=event.id,
            title=title,
            message=message,
        ))


@student_router.get("", response_model=list[EventResponse])
def list_events(
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    include_past: bool = False,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    query = db.query(models.CampusEvent).filter_by(status="published")
    now = datetime.utcnow()
    if include_past:
        query = query.filter(models.CampusEvent.starts_at < now)
    else:
        query = query.filter(models.CampusEvent.ends_at >= now)
    if category and category.strip():
        query = query.filter(models.CampusEvent.category.ilike(category.strip()))
    if date_from:
        query = query.filter(models.CampusEvent.starts_at >= _utc_naive(date_from))
    if date_to:
        query = query.filter(models.CampusEvent.starts_at < _utc_naive(date_to) + timedelta(days=1))
    events = query.order_by(models.CampusEvent.starts_at.asc()).all()
    return [_event_response(db, event) for event in events]


@student_router.get("/mine/rsvps", response_model=list[EventResponse])
def list_my_rsvps(
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    events = db.query(models.CampusEvent).join(models.EventRSVP).filter(
        models.EventRSVP.student_id == student.id,
        models.CampusEvent.status.in_(["published", "cancelled"]),
    ).order_by(models.CampusEvent.starts_at.asc()).all()
    return [_event_response(db, event) for event in events]


@student_router.get("/notifications", response_model=list[EventNotificationResponse])
def list_event_notifications(
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    return db.query(models.EventNotification).filter_by(user_id=student.id).order_by(
        models.EventNotification.created_at.desc()
    ).limit(100).all()


@student_router.post("/notifications/{notification_id}/read", status_code=204)
def mark_event_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    item = db.query(models.EventNotification).filter_by(id=notification_id, user_id=student.id).first()
    if item and not item.read_at:
        item.read_at = datetime.utcnow()
        db.commit()
    return Response(status_code=204)


@student_router.get("/{event_id}", response_model=EventResponse)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    event = db.query(models.CampusEvent).filter_by(id=event_id, status="published").first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found.")
    return _event_response(db, event)


@student_router.post("/{event_id}/rsvp", response_model=EventResponse)
def rsvp_to_event(
    event_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    event = db.query(models.CampusEvent).filter_by(id=event_id, status="published").first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found.")
    if event.starts_at <= datetime.utcnow():
        raise HTTPException(status_code=400, detail="RSVPs are closed for this event.")
    rsvp = db.query(models.EventRSVP).filter_by(event_id=event.id, student_id=student.id).first()
    if not rsvp:
        rsvp = models.EventRSVP(event_id=event.id, student_id=student.id)
        db.add(rsvp)
        db.flush()
        schedule_event_reminders(db, rsvp, event)
        db.add(models.EventNotification(
            user_id=student.id,
            event_id=event.id,
            title="You’re registered",
            message=f"Your RSVP for {event.title} is confirmed.",
        ))
        db.commit()
    return _event_response(db, event)


@student_router.delete("/{event_id}/rsvp", status_code=204)
def cancel_rsvp(
    event_id: int,
    db: Session = Depends(get_db),
    student: models.User = Depends(get_current_student),
):
    rsvp = db.query(models.EventRSVP).filter_by(event_id=event_id, student_id=student.id).first()
    if rsvp:
        db.delete(rsvp)
        db.commit()
    return Response(status_code=204)


@admin_router.get("", response_model=list[EventResponse])
def admin_list_events(
    status: str | None = Query(default=None, pattern="^(draft|published|cancelled|archived)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.CampusEvent)
    if status:
        query = query.filter_by(status=status)
    return [_event_response(db, event) for event in query.order_by(models.CampusEvent.starts_at.desc()).all()]


@admin_router.post("", response_model=EventResponse, status_code=201)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    values = payload.model_dump()
    for key in ("title", "description", "category", "organizer"):
        values[key] = values[key].strip()
    event = models.CampusEvent(**values, created_by=admin.id)
    db.add(event)
    db.commit()
    db.refresh(event)
    return _event_response(db, event)


@admin_router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin),
):
    event = db.query(models.CampusEvent).filter_by(id=event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found.")
    was_published = event.status == "published"
    values = payload.model_dump()
    for key in ("title", "description", "category", "organizer"):
        values[key] = values[key].strip()
    for key, value in values.items():
        setattr(event, key, value)
    if was_published and event.status == "cancelled":
        _notify_rsvps(db, event, "Event cancelled", f"{event.title} has been cancelled.")
    elif was_published and event.status == "published":
        _notify_rsvps(db, event, "Event updated", f"Details for {event.title} have changed. Please review the event page.")
    refresh_event_reminders(db, event)
    db.commit()
    db.refresh(event)
    return _event_response(db, event)


@admin_router.get("/{event_id}/attendees", response_model=list[RSVPResponse])
def list_attendees(event_id: int, db: Session = Depends(get_db)):
    if not db.query(models.CampusEvent.id).filter_by(id=event_id).first():
        raise HTTPException(status_code=404, detail="Event not found.")
    rows = db.query(models.EventRSVP, models.User).join(
        models.User, models.User.id == models.EventRSVP.student_id
    ).filter(models.EventRSVP.event_id == event_id).order_by(models.EventRSVP.created_at.asc()).all()
    return [RSVPResponse(
        id=rsvp.id,
        event_id=rsvp.event_id,
        student_id=rsvp.student_id,
        student_name=user.name,
        student_email=user.email,
        created_at=rsvp.created_at,
    ) for rsvp, user in rows]
