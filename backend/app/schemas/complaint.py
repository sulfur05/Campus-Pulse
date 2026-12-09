from datetime import datetime
from pydantic import BaseModel, ConfigDict
from pydantic import Field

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