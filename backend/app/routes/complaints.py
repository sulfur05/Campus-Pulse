from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.schemas.complaint import ComplaintSubmissionResponse

from app.database import get_db
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintStatusUpdate
)
from app.services import complaint_service

router = APIRouter(
    prefix="/complaints",
    tags=["Complaints"]
)


# Submit a complaint
@router.post("/", response_model=ComplaintSubmissionResponse)
def create_complaint(
    complaint_data: ComplaintCreate,
    student_id: int,
    db: Session = Depends(get_db)
):
    return complaint_service.create_complaint(
        db, complaint_data, student_id
)


# Get all complaints
@router.get("/", response_model=list[ComplaintResponse])
def get_all_complaints(db: Session = Depends(get_db)):
    return complaint_service.get_all_complaints(db)


# Get complaints submitted by a student
@router.get("/student/{student_id}", response_model=list[ComplaintResponse])
def get_student_complaints(
    student_id: int,
    db: Session = Depends(get_db)
):
    return complaint_service.get_student_complaints(db, student_id)


# Get a specific complaint
@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(
    complaint_id: int,
    db: Session = Depends(get_db)
):
    complaint = complaint_service.get_complaint_by_id(
        db, complaint_id
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    return complaint


# Update complaint status
@router.patch("/{complaint_id}/status", response_model=ComplaintResponse)
def update_complaint_status(
    complaint_id: int,
    update_data: ComplaintStatusUpdate,
    db: Session = Depends(get_db)
):
    try:
        complaint = complaint_service.update_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=update_data.new_status,
            remarks=update_data.remarks,
            updated_by=None
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    return complaint