from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
    Index
)

from sqlalchemy.orm import relationship

from app.database import Base


# ==========================================
# USERS TABLE
# ==========================================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(String(255), unique=True, nullable=False, index=True)

    role = Column(String(20), nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    complaints = relationship(
        "Complaint",
        back_populates="student"
    )

    updates = relationship(
        "ComplaintUpdate",
        back_populates="updater"
    )


# ==========================================
# COMPLAINTS TABLE
# ==========================================

class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    title = Column(String(200), nullable=False)

    description = Column(Text, nullable=False)

    category = Column(String(100), nullable=True)

    location = Column(String(150), nullable=False)

    department = Column(String(100), nullable=True)

    priority = Column(String(20), default="Medium", nullable=False)

    status = Column(String(30), default="Received", nullable=False)

    confidence = Column(Float, nullable=True)

    incident_id = Column(Integer, nullable=True, index=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

    # Relationships
    student = relationship(
        "User",
        back_populates="complaints"
    )

    updates = relationship(
        "ComplaintUpdate",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintUpdate.created_at"
    )

    __table_args__ = (
        Index("ix_complaints_category", "category"),
        Index("ix_complaints_location", "location"),
        Index("ix_complaints_status", "status"),
    )


# ==========================================
# COMPLAINT UPDATES TABLE
# ==========================================

class ComplaintUpdate(Base):
    __tablename__ = "complaint_updates"

    id = Column(Integer, primary_key=True, index=True)

    complaint_id = Column(
        Integer,
        ForeignKey("complaints.id"),
        nullable=False
    )

    old_status = Column(String(30), nullable=True)

    new_status = Column(String(30), nullable=False)

    remarks = Column(Text, nullable=True)

    updated_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    complaint = relationship(
        "Complaint",
        back_populates="updates"
    )

    updater = relationship(
        "User",
        back_populates="updates"
    )


# ==========================================
# DOCUMENTS TABLE
# ==========================================

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)

    filename = Column(String(255), nullable=False)

    uploaded_at = Column(DateTime, default=datetime.utcnow)