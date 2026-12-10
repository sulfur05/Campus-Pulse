from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer


MaterialType = Literal["notes", "study_guide", "practice_questions", "reference", "other"]


class StudyMaterialResponse(BaseModel):
    id: int
    uploader_id: int
    uploader_name: str
    title: str
    description: str
    course: str
    semester: str
    subject: str
    material_type: str
    original_filename: str
    size_bytes: int
    status: str
    helpful_count: int = 0
    is_helpful: bool = False
    is_bookmarked: bool = False
    is_owner: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at", "updated_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class StudyMaterialReportCreate(BaseModel):
    reason: Literal["incorrect", "copyright", "inappropriate", "spam", "other"]
    details: str | None = Field(default=None, max_length=1000)


class StudyMaterialReportResponse(BaseModel):
    id: int
    material_id: int
    material_title: str
    material_status: str
    reporter_name: str
    reason: str
    details: str | None
    status: str
    created_at: datetime

    @field_serializer("created_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
