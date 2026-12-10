from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator


class LostFoundPostCreate(BaseModel):
    post_type: Literal["lost", "found"]
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=10, max_length=5000)
    category: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=160)
    incident_date: datetime
    verification_details: str | None = Field(default=None, max_length=1500)

    @field_validator("incident_date")
    @classmethod
    def normalize_datetime(cls, value: datetime) -> datetime:
        return value.astimezone(timezone.utc).replace(tzinfo=None) if value.tzinfo else value


class LostFoundPostUpdate(LostFoundPostCreate):
    status: Literal["open", "resolved", "closed"] = "open"


class LostFoundImageResponse(BaseModel):
    id: int
    url: str


class LostFoundPostResponse(BaseModel):
    id: int
    author_id: int
    author_name: str
    post_type: str
    title: str
    description: str
    category: str
    location: str
    incident_date: datetime
    verification_details: str | None = None
    status: str
    images: list[LostFoundImageResponse]
    created_at: datetime
    updated_at: datetime
    is_owner: bool = False

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("incident_date", "created_at", "updated_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class LostFoundClaimCreate(BaseModel):
    message: str = Field(min_length=10, max_length=1500)


class LostFoundClaimDecision(BaseModel):
    status: Literal["accepted", "declined"]


class LostFoundClaimResponse(BaseModel):
    id: int
    post_id: int
    post_title: str
    post_type: str
    message: str
    status: str
    created_at: datetime
    counterparty_name: str | None = None
    counterparty_email: str | None = None
    verification_details: str | None = None

    @field_serializer("created_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class LostFoundReportCreate(BaseModel):
    reason: Literal["misleading", "spam", "inappropriate", "privacy", "other"]
    details: str | None = Field(default=None, max_length=1000)


class LostFoundReportResponse(BaseModel):
    id: int
    post_id: int
    post_title: str
    post_status: str
    reporter_name: str
    reason: str
    details: str | None
    status: str
    created_at: datetime

    @field_serializer("created_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
