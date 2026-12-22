import json
from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Float, Text, DateTime, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from .database import Base

def utcnow():
    return datetime.now(timezone.utc)

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    ticket_number = Column(String(32), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    raw_description = Column(Text, nullable=False)
    
    # Ingestion agent extractions
    issue_type = Column(String(64), nullable=False, index=True)
    detected_risks_json = Column(Text, default="[]")  # Serialized list of strings
    urgency_hint = Column(String(32), default="medium")
    
    # Priority & Severity
    severity_score = Column(Float, default=25.0)  # 0 to 100
    severity_level = Column(String(32), default="LOW", index=True)  # LOW, MEDIUM, HIGH, CRITICAL
    
    # Location Intelligence
    ward_id = Column(String(32), nullable=False, index=True)
    ward_name = Column(String(128), nullable=False)
    raw_location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    
    # Department & Workflow
    assigned_department = Column(String(128), nullable=False, index=True)
    status = Column(String(32), default="SUBMITTED", index=True)  # SUBMITTED, IN_PROGRESS, ESCALATED, RESOLVED
    escalation_level = Column(Integer, default=0, index=True)  # 0: Normal, 1: Supervisor, 2: Commissioner
    reported_by_count = Column(Integer, default=1)
    
    # Contact & Media
    citizen_contact = Column(String(128), nullable=True)
    image_url = Column(String(512), nullable=True)
    
    # SLA Management
    sla_hours = Column(Integer, default=48)
    sla_deadline = Column(DateTime, nullable=False, index=True)
    
    # Verification & Hybrid Assignment (Agent 7 & Agent 9 Extensions)
    verification_status = Column(String(32), default="VERIFIED", index=True)  # PENDING_VERIFICATION, VERIFIED, REJECTED, NEEDS_INFO
    verification_confidence = Column(Float, default=0.92)
    verification_notes = Column(Text, nullable=True)
    
    assigned_admin_id = Column(Integer, ForeignKey("admin_profiles.id", ondelete="SET NULL"), nullable=True)
    assigned_admin_name = Column(String(128), default="Central Municipal Dispatch")
    assignment_mode = Column(String(32), default="AUTOMATIC", index=True)  # AUTOMATIC, MANUAL_CRITICAL_PENDING, APPROVED, REASSIGNED
    
    # Progress Monitoring (Agent 10)
    progress_percentage = Column(Integer, default=0)  # 0 to 100
    work_notes = Column(Text, nullable=True)
    severity_breakdown_json = Column(Text, default="{}")
    
    # Timestamps
    created_at = Column(DateTime, default=utcnow, index=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    resolved_at = Column(DateTime, nullable=True)
    
    # Resolution details
    resolution_notes = Column(Text, nullable=True)
    resolved_by = Column(String(128), nullable=True)
    
    # Relationships
    logs = relationship("IncidentLog", back_populates="incident", cascade="all, delete-orphan", order_by="IncidentLog.timestamp.desc()")
    duplicate_reports = relationship("DuplicateReport", back_populates="parent_incident", cascade="all, delete-orphan")
    assigned_admin = relationship("AdminAssignmentProfile", back_populates="assigned_incidents")

    @property
    def detected_risks(self):
        try:
            return json.loads(self.detected_risks_json) if self.detected_risks_json else []
        except Exception:
            return []

    @detected_risks.setter
    def detected_risks(self, value):
        self.detected_risks_json = json.dumps(value if isinstance(value, list) else [])

    @property
    def severity_breakdown(self):
        try:
            return json.loads(self.severity_breakdown_json) if self.severity_breakdown_json else {}
        except Exception:
            return {}

    @severity_breakdown.setter
    def severity_breakdown(self, value):
        self.severity_breakdown_json = json.dumps(value if isinstance(value, dict) else {})


class AdminAssignmentProfile(Base):
    __tablename__ = "admin_profiles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    role_title = Column(String(128), default="Municipal Executive Officer")
    email = Column(String(128), unique=True, index=True, nullable=False)
    phone = Column(String(32), default="+91 98765 00000")
    department = Column(String(128), nullable=False, index=True)
    assigned_wards_json = Column(Text, default="[]")  # List of ward IDs
    current_load = Column(Integer, default=0)
    max_capacity = Column(Integer, default=15)
    password = Column(String(128), default="admin123")
    is_active = Column(Integer, default=1)  # 1: active, 0: off-duty
    created_at = Column(DateTime, default=utcnow)

    assigned_incidents = relationship("Incident", back_populates="assigned_admin")

    @property
    def assigned_wards(self):
        try:
            return json.loads(self.assigned_wards_json) if self.assigned_wards_json else []
        except Exception:
            return []

    @assigned_wards.setter
    def assigned_wards(self, value):
        self.assigned_wards_json = json.dumps(value if isinstance(value, list) else [])


class ComplaintVerification(Base):
    __tablename__ = "complaint_verifications"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    ticket_number = Column(String(32), nullable=False, index=True)
    status = Column(String(32), default="VERIFIED")  # VERIFIED, FLAGGED_SPAM, NEEDS_REVIEW, REJECTED
    confidence = Column(Float, default=0.92)
    spam_score = Column(Float, default=0.05)  # 0.0 to 1.0
    evidence_authenticity = Column(String(64), default="CONFIRMED_GENUINE")
    reasoning = Column(Text, nullable=False)
    verified_by = Column(String(128), default="AI Verification Agent (Autonomous)")
    verified_at = Column(DateTime, default=utcnow)


class ComplaintAssignment(Base):
    __tablename__ = "complaint_assignments"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    ticket_number = Column(String(32), nullable=False)
    admin_profile_id = Column(Integer, ForeignKey("admin_profiles.id", ondelete="SET NULL"), nullable=True)
    admin_name = Column(String(128), nullable=False)
    department = Column(String(128), nullable=False)
    assignment_type = Column(String(32), default="AUTOMATIC")  # AUTOMATIC, MANUAL_CRITICAL_PENDING, APPROVED, REASSIGNED
    approval_status = Column(String(32), default="AUTO_APPROVED")  # AUTO_APPROVED, PENDING_ADMIN_APPROVAL, APPROVED, REJECTED
    approved_by = Column(String(128), nullable=True)
    assigned_at = Column(DateTime, default=utcnow)
    notes = Column(Text, nullable=True)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    recipient_role = Column(String(32), default="CITIZEN", index=True)  # CITIZEN, ADMIN
    recipient_identifier = Column(String(128), nullable=True, index=True)  # Citizen phone/email or Admin email
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(64), default="SUBMISSION", index=True)  # SUBMISSION, VERIFICATION, ASSIGNMENT, PROGRESS, WARNING, ESCALATION, RESOLUTION, SMS_DISPATCH
    incident_id = Column(Integer, ForeignKey("incidents.id", ondelete="CASCADE"), nullable=True)
    ticket_number = Column(String(32), nullable=True, index=True)
    is_read = Column(Integer, default=0, index=True)  # 0: unread, 1: read
    created_at = Column(DateTime, default=utcnow, index=True)


class SmsDispatch(Base):
    __tablename__ = "sms_dispatches"

    id = Column(Integer, primary_key=True, index=True)
    recipient_role = Column(String(32), default="ADMIN", index=True)  # ADMIN, CITIZEN
    recipient_name = Column(String(128), nullable=False)
    phone_number = Column(String(32), nullable=False, index=True)
    message = Column(Text, nullable=False)
    ticket_number = Column(String(32), nullable=True, index=True)
    dispatch_type = Column(String(64), default="TASK_ALLOCATION")  # TASK_ALLOCATION, PROGRESS_UPDATE, RESOLUTION, URGENT_DISPATCH, SUBMISSION
    status = Column(String(32), default="DELIVERED")  # DELIVERED, SENT, QUEUED
    gateway_id = Column(String(64), nullable=True)  # e.g. "DLT-AIRTEL-98214"
    sent_at = Column(DateTime, default=utcnow, index=True)


class IncidentLog(Base):
    __tablename__ = "incident_logs"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    ticket_number = Column(String(32), nullable=False, index=True)
    event_type = Column(String(64), nullable=False)  # CREATED, CLUSTER_MERGED, STATUS_CHANGE, ESCALATED, RESOLVED, AUDIT
    actor = Column(String(128), nullable=False)
    message = Column(Text, nullable=False)
    metadata_json = Column(Text, default="{}")
    timestamp = Column(DateTime, default=utcnow, index=True)

    incident = relationship("Incident", back_populates="logs")


class DuplicateReport(Base):
    __tablename__ = "duplicate_reports"

    id = Column(Integer, primary_key=True, index=True)
    parent_incident_id = Column(Integer, ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    ticket_number = Column(String(32), nullable=False)
    description = Column(Text, nullable=False)
    raw_location = Column(String(255), nullable=True)
    citizen_contact = Column(String(128), nullable=True)
    distance_meters = Column(Float, default=0.0)
    created_at = Column(DateTime, default=utcnow)

    parent_incident = relationship("Incident", back_populates="duplicate_reports")
