import logging
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from ..models import Incident, IncidentLog, Notification, AdminAssignmentProfile
from ..services.sms_service import notify_citizen_progress_update

logger = logging.getLogger("CivicPulse.ProgressMonitoringAgent")

def update_work_progress(
    db: Session,
    incident_id: int,
    progress_percentage: int,
    work_notes: str,
    updated_by: str = "Field Engineer / Operations Admin",
    mark_resolved: bool = False
) -> Incident:
    """
    Agent 10: Work Progress Monitoring & Notification Agent
    Updates remediation percentage, records chronological audit logs,
    and automatically dispatches in-app notifications to both Citizen and Admin.
    """
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise ValueError(f"Incident with ID {incident_id} not found.")

    now = datetime.now(timezone.utc)
    clamped_progress = max(0, min(100, progress_percentage))
    old_status = inc.status
    old_progress = inc.progress_percentage

    inc.progress_percentage = clamped_progress
    inc.work_notes = work_notes
    inc.updated_at = now

    # Determine status transition based on progress
    if mark_resolved or clamped_progress == 100:
        inc.status = "RESOLVED"
        inc.resolved_at = now
        inc.resolution_notes = work_notes or "Field remediation verified and completed."
        inc.resolved_by = updated_by
        inc.escalation_level = 0  # Clears escalation on resolution
        new_status = "RESOLVED"

        # Decrement officer load
        if inc.assigned_admin_id:
            profile = db.query(AdminAssignmentProfile).filter(AdminAssignmentProfile.id == inc.assigned_admin_id).first()
            if profile and profile.current_load > 0:
                profile.current_load -= 1
    elif clamped_progress > 0 and inc.status != "ESCALATED":
        inc.status = "IN_PROGRESS"
        new_status = "IN_PROGRESS"
    else:
        new_status = inc.status

    # Record Audit Log
    log = IncidentLog(
        incident_id=inc.id,
        ticket_number=inc.ticket_number,
        event_type="PROGRESS_UPDATE" if new_status != "RESOLVED" else "RESOLVED",
        actor=updated_by,
        message=(
            f"Remediation progress updated from {old_progress}% to {clamped_progress}%. "
            f"Status: {new_status}. Field Notes: {work_notes}"
        ),
        timestamp=now
    )
    db.add(log)

    # ── IN-APP NOTIFICATIONS (CITIZEN & ADMIN) ──
    # 1. Citizen Notification
    citizen_title = f"Resolution Update: #{inc.ticket_number} ({clamped_progress}% Done)" if new_status != "RESOLVED" else f"Grievance Resolved: #{inc.ticket_number}"
    citizen_msg = (
        f"Your civic grievance '{inc.title}' is now {clamped_progress}% complete. "
        f"Notes: {work_notes}" if new_status != "RESOLVED" else
        f"Your civic grievance has been officially resolved by {updated_by}. Thank you for helping keep the city safe!"
    )
    
    db.add(Notification(
        recipient_role="CITIZEN",
        recipient_identifier=inc.citizen_contact or "citizen",
        title=citizen_title,
        message=citizen_msg,
        notification_type="PROGRESS" if new_status != "RESOLVED" else "RESOLUTION",
        incident_id=inc.id,
        ticket_number=inc.ticket_number
    ))

    # 2. Admin Operational Notification
    admin_title = f"Work Progress Logged: #{inc.ticket_number}"
    admin_msg = f"{updated_by} logged {clamped_progress}% completion for #{inc.ticket_number} ({inc.assigned_department})."
    
    db.add(Notification(
        recipient_role="ADMIN",
        recipient_identifier="admin@civicpulse.gov.in",
        title=admin_title,
        message=admin_msg,
        notification_type="PROGRESS",
        incident_id=inc.id,
        ticket_number=inc.ticket_number
    ))

    # 3. Telecom Mobile SMS to Citizen about their Complaint Progress
    notify_citizen_progress_update(
        db=db,
        citizen_name="Citizen",
        citizen_phone=inc.citizen_contact,
        ticket_number=inc.ticket_number,
        title=inc.title,
        progress_percentage=clamped_progress,
        status=new_status,
        work_notes=work_notes,
        updated_by=updated_by
    )

    db.commit()
    db.refresh(inc)
    return inc


def check_and_notify_sla_warnings(db: Session) -> int:
    """
    Agent 10: Autonomous SLA Warning & Stall Detector
    Inspects active incidents nearing SLA breach (75% elapsed SLA time with <50% progress).
    Sends advance warnings before full breach.
    """
    now = datetime.now(timezone.utc)
    active = db.query(Incident).filter(
        Incident.status.in_(["SUBMITTED", "IN_PROGRESS"])
    ).all()

    warning_count = 0
    for inc in active:
        deadline = inc.sla_deadline
        if deadline.tzinfo is None:
            deadline = deadline.replace(tzinfo=timezone.utc)
        
        created = inc.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)

        total_sla_seconds = max(3600, (deadline - created).total_seconds())
        elapsed_seconds = (now - created).total_seconds()
        elapsed_ratio = elapsed_seconds / total_sla_seconds

        # If 75% of SLA has passed and progress is under 40%
        if 0.75 <= elapsed_ratio < 1.0 and inc.progress_percentage < 40:
            existing_warning = db.query(Notification).filter(
                Notification.incident_id == inc.id,
                Notification.notification_type == "WARNING"
            ).first()

            if not existing_warning:
                hours_left = max(0.5, (deadline - now).total_seconds() / 3600.0)
                notice = Notification(
                    recipient_role="ADMIN",
                    recipient_identifier=inc.assigned_admin_name,
                    title=f"⚠️ SLA At-Risk Warning: #{inc.ticket_number}",
                    message=(
                        f"Ticket #{inc.ticket_number} in {inc.ward_id} is at {inc.progress_percentage}% progress "
                        f"with only {hours_left:.1f} hours remaining before SLA breach!"
                    ),
                    notification_type="WARNING",
                    incident_id=inc.id,
                    ticket_number=inc.ticket_number
                )
                db.add(notice)
                warning_count += 1

    if warning_count > 0:
        db.commit()
    return warning_count
