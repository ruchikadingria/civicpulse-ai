import logging
import random
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from ..models import SmsDispatch, Notification

logger = logging.getLogger("CivicPulse.SmsGateway")

def normalize_indian_phone(phone: Optional[str], default_prefix: str = "+91 98101 ") -> str:
    """
    Ensures phone number complies with standard Indian telecom mobile formatting.
    """
    if not phone or str(phone).strip() in ["", "null", "None", "+91 98000 00000"]:
        suffix = random.randint(10000, 99999)
        return f"{default_prefix}{suffix}"
    
    clean = str(phone).strip()
    if clean.startswith("+91"):
        return clean
    if clean.startswith("91") and len(clean) == 12:
        return f"+{clean[:2]} {clean[2:7]} {clean[7:]}"
    if len(clean) == 10 and clean.isdigit():
        return f"+91 {clean[:5]} {clean[5:]}"
    return clean


def dispatch_sms(
    db: Session,
    recipient_role: str,
    recipient_name: str,
    phone_number: Optional[str],
    message: str,
    ticket_number: Optional[str] = None,
    dispatch_type: str = "TASK_ALLOCATION"
) -> SmsDispatch:
    """
    Simulates high-reliability Telecom DLT Gateway outbound SMS transmission
    to Indian Mobile Subscribers (Airtel / Jio / Vi / BSNL).
    """
    now = datetime.now(timezone.utc)
    role_upper = recipient_role.upper()
    default_pre = "+91 98101 " if role_upper == "ADMIN" else "+91 98111 "
    norm_phone = normalize_indian_phone(phone_number, default_prefix=default_pre)
    
    gateway_id = f"DLT-GOV-{random.randint(10200, 99890)}"
    
    # 1. Create SmsDispatch persistent record
    sms = SmsDispatch(
        recipient_role=role_upper,
        recipient_name=recipient_name or ("Municipal Officer" if role_upper == "ADMIN" else "Citizen"),
        phone_number=norm_phone,
        message=message,
        ticket_number=ticket_number,
        dispatch_type=dispatch_type,
        status="DELIVERED",
        gateway_id=gateway_id,
        sent_at=now
    )
    db.add(sms)

    # 2. Also register in standard In-App Notifications so user sees it in the bell drawer
    title_icon = "📱 SMS to Officer" if role_upper == "ADMIN" else "📱 SMS to Citizen"
    db.add(Notification(
        recipient_role=role_upper,
        recipient_identifier=norm_phone,
        title=f"{title_icon}: #{ticket_number or 'CIVIC'}",
        message=f"[SMS Delivered to {norm_phone}]: {message}",
        notification_type="SMS_DISPATCH",
        ticket_number=ticket_number,
        created_at=now
    ))

    db.commit()
    db.refresh(sms)

    logger.info(
        f"📱 [DLT-SMS GATEWAY OUTBOUND] Delivered to {norm_phone} ({recipient_name}) | "
        f"Ticket: {ticket_number} | Type: {dispatch_type} | ID: {gateway_id} | Body: '{message}'"
    )

    return sms


def notify_admin_task_allocated(
    db: Session,
    admin_name: str,
    admin_phone: Optional[str],
    ticket_number: str,
    title: str,
    ward_name: str,
    department: str,
    sla_hours: int,
    severity: str
) -> SmsDispatch:
    """
    Dispatches SMS to administrative officer upon ticket assignment or reassignment.
    """
    msg = (
        f"[CIVICPULSE GOV] Alert {admin_name}: Grievance #{ticket_number} ('{title}') "
        f"alloted to you in {ward_name} ({department}). Priority: {severity}. "
        f"SLA Target: {sla_hours}h. Please initiate field inspection."
    )
    return dispatch_sms(
        db=db,
        recipient_role="ADMIN",
        recipient_name=admin_name,
        phone_number=admin_phone,
        message=msg,
        ticket_number=ticket_number,
        dispatch_type="TASK_ALLOCATION"
    )


def notify_citizen_progress_update(
    db: Session,
    citizen_name: str,
    citizen_phone: Optional[str],
    ticket_number: str,
    title: str,
    progress_percentage: int,
    status: str,
    work_notes: str,
    updated_by: str
) -> SmsDispatch:
    """
    Dispatches SMS to citizen detailing grievance remediation milestones and final resolution.
    """
    if status == "RESOLVED" or progress_percentage == 100:
        msg = (
            f"[CIVICPULSE GOV] Resolved: Ticket #{ticket_number} ('{title}') has been "
            f"OFFICIALLY RESOLVED by {updated_by}. Work verified: {work_notes}. "
            f"Thank you for keeping our city safe & clean."
        )
        dispatch_type = "RESOLUTION"
    else:
        msg = (
            f"[CIVICPULSE GOV] Update on Ticket #{ticket_number}: Remediation is now {progress_percentage}% complete. "
            f"Status: {status}. Notes: {work_notes}. Track live at civicpulse.gov.in"
        )
        dispatch_type = "PROGRESS_UPDATE"

    return dispatch_sms(
        db=db,
        recipient_role="CITIZEN",
        recipient_name=citizen_name or "Citizen",
        phone_number=citizen_phone,
        message=msg,
        ticket_number=ticket_number,
        dispatch_type=dispatch_type
    )
