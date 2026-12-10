from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator, model_validator


EventStatus = Literal["draft", "published", "cancelled", "archived"]


class EventCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=1, max_length=10000)
    category: str = Field(min_length=2, max_length=80)
    starts_at: datetime
    ends_at: datetime
    location: str | None = Field(default=None, max_length=200)
    online_url: str | None = Field(default=None, max_length=1000)
    organizer: str = Field(min_length=2, max_length=160)
    registration_url: str | None = Field(default=None, max_length=1000)
    status: EventStatus = "draft"

    @field_validator("starts_at", "ends_at")
    @classmethod
    def normalize_datetime(cls, value: datetime) -> datetime:
        if value.tzinfo is not None:
            return value.astimezone(timezone.utc).replace(tzinfo=None)
        return value

    @model_validator(mode="after")
    def validate_event(self):
        if self.ends_at <= self.starts_at:
            raise ValueError("Event end time must be after its start time.")
        if not self.location and not self.online_url:
            raise ValueError("Provide a campus location or online meeting URL.")
        return self


class EventUpdate(EventCreate):
    pass


class EventResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    starts_at: datetime
    ends_at: datetime
    location: str | None
    online_url: str | None
    organizer: str
    registration_url: str | None
    status: str
    created_by: int
    created_at: datetime
    updated_at: datetime
    rsvp_count: int = 0

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("starts_at", "ends_at", "created_at", "updated_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class RSVPResponse(BaseModel):
    id: int
    event_id: int
    student_id: int
    student_name: str | None = None
    student_email: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class EventNotificationResponse(BaseModel):
    id: int
    event_id: int
    title: str
    message: str
    read_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("read_at", "created_at")
    def serialize_utc(self, value: datetime | None) -> datetime | None:
        return value.replace(tzinfo=timezone.utc) if value and value.tzinfo is None else value
