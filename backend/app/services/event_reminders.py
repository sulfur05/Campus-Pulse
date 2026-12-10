import asyncio
import logging
from datetime import datetime, timedelta

from sqlalchemy import update

from app import models
from app.database import SessionLocal

logger = logging.getLogger(__name__)
REMINDER_WINDOWS = (("24h", timedelta(hours=24)), ("1h", timedelta(hours=1)))


def schedule_event_reminders(db, rsvp: models.EventRSVP, event: models.CampusEvent) -> None:
    now = datetime.utcnow()
    for kind, lead_time in REMINDER_WINDOWS:
        already_sent = db.query(models.EventReminder.id).filter_by(rsvp_id=rsvp.id, kind=kind).filter(
            models.EventReminder.sent_at.is_not(None)
        ).first()
        if already_sent:
            continue
        notify_at = event.starts_at - lead_time
        # Do not send a late reminder if someone RSVPs inside its lead window.
        if notify_at > now:
            db.add(models.EventReminder(rsvp_id=rsvp.id, kind=kind, notify_at=notify_at))


def refresh_event_reminders(db, event: models.CampusEvent) -> None:
    now = datetime.utcnow()
    rsvps = db.query(models.EventRSVP).filter_by(event_id=event.id).all()
    for rsvp in rsvps:
        db.query(models.EventReminder).filter_by(rsvp_id=rsvp.id, sent_at=None).delete(synchronize_session=False)
        if event.status == "published":
            schedule_event_reminders(db, rsvp, event)


def dispatch_due_event_reminders() -> None:
    db = SessionLocal()
    now = datetime.utcnow()
    try:
        due = db.query(models.EventReminder).filter(
            models.EventReminder.sent_at.is_(None),
            models.EventReminder.notify_at <= now,
        ).order_by(models.EventReminder.notify_at.asc()).limit(200).all()
        for reminder in due:
            claimed = db.execute(
                update(models.EventReminder)
                .where(models.EventReminder.id == reminder.id, models.EventReminder.sent_at.is_(None))
                .values(sent_at=now)
            )
            if claimed.rowcount != 1:
                continue
            rsvp = db.query(models.EventRSVP).filter_by(id=reminder.rsvp_id).first()
            if not rsvp or rsvp.event.status != "published":
                continue
            label = "24 hours" if reminder.kind == "24h" else "1 hour"
            db.add(models.EventNotification(
                user_id=rsvp.student_id,
                event_id=rsvp.event_id,
                title="Event reminder",
                message=f"{rsvp.event.title} starts in {label}.",
            ))
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Could not dispatch event reminders")
    finally:
        db.close()


async def event_reminder_loop() -> None:
    while True:
        await asyncio.to_thread(dispatch_due_event_reminders)
        await asyncio.sleep(60)
