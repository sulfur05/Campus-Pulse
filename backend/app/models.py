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


class OTPChallenge(Base):
    __tablename__ = "otp_challenges"

    email = Column(String(255), primary_key=True)
    roll_number = Column(String(80), nullable=False)
    otp_hash = Column(String(64), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AuthSession(Base):
    __tablename__ = "auth_sessions"

    id = Column(String(64), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    expires_at = Column(DateTime, nullable=False)
    revoked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AuthRateLimit(Base):
    __tablename__ = "auth_rate_limits"

    key = Column(String(255), primary_key=True)
    window_started_at = Column(DateTime, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    blocked_until = Column(DateTime, nullable=True)


class ComplaintComment(Base):
    __tablename__ = "complaint_comments"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ComplaintAttachment(Base):
    __tablename__ = "complaint_attachments"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    uploader_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(80), nullable=False, unique=True)
    content_type = Column(String(100), nullable=False)
    size_bytes = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ComplaintAssignment(Base):
    __tablename__ = "complaint_assignments"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    department = Column(String(100), nullable=False)
    assignee = Column(String(160), nullable=True)
    assigned_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class DuplicateReview(Base):
    __tablename__ = "duplicate_reviews"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    matched_complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    similarity = Column(Float, nullable=False)
    decision = Column(String(20), default="pending", nullable=False, index=True)
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    review_note = Column(Text, nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class StudentNotification(Base):
    __tablename__ = "student_notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    title = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
