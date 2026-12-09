from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class ComplaintStatusUpdate(BaseModel):
    new_status: str
    remarks: str | None = None

class ComplaintCreate(BaseModel):
    title: str
    description: str
    location: str


class ComplaintResponse(BaseModel):
    id: int
    student_id: int
    title: str
    description: str
    category: str | None
    location: str
    department: str | None
    priority: str
    status: str
    confidence: float | None
    incident_id: int | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ComplaintSubmissionResponse(BaseModel):
    complaint: ComplaintResponse
    duplicate_found: bool
    possible_duplicates: list[dict] = Field(default_factory=list)


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


class CommentResponse(BaseModel):
    id: int
    complaint_id: int
    author_id: int
    author_name: str
    author_role: str
    body: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StatusHistoryResponse(BaseModel):
    id: int
    complaint_id: int
    old_status: str | None
    new_status: str
    remarks: str | None
    updated_by: int | None
    updater_name: str | None
    created_at: datetime


class AssignmentCreate(BaseModel):
    department: str = Field(min_length=1, max_length=100)
    assignee: str | None = Field(default=None, max_length=160)


class AssignmentResponse(BaseModel):
    id: int
    complaint_id: int
    department: str
    assignee: str | None
    assigned_by: int
    assigned_by_name: str | None
    created_at: datetime


class AttachmentResponse(BaseModel):
    id: int
    complaint_id: int
    uploader_id: int
    original_filename: str
    content_type: str
    size_bytes: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationResponse(BaseModel):
    id: int
    complaint_id: int
    title: str
    message: str
    read_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DuplicateReviewDecision(BaseModel):
    decision: str = Field(pattern="^(merge|separate)$")
    review_note: str | None = Field(default=None, max_length=2000)
