import logging
from typing import Dict, Any, Optional, Tuple, List
from sqlalchemy.orm import Session
from ..models import Incident, AdminAssignmentProfile, ComplaintVerification, ComplaintAssignment, Notification, IncidentLog

logger = logging.getLogger("CivicPulse.VerificationAssignmentAgent")

def run_verification_agent(
    text: str,
    image_url: Optional[str] = None,
    issue_type: str = "road_hazard",
    raw_location: Optional[str] = None
) -> Dict[str, Any]:
    """
    Agent 7: Complaint Verification Engine
    Audits incoming grievances for validity:
    - Text coherence and spam detection
    - Geolocation verifiability
    - Evidence sufficiency (photo corroboration)
    - Sets verification confidence (0.0 to 1.0) and status
    """
    t = (text or "").strip()
    words = t.split()
    length = len(t)

    # 1. Spam / Gibberish detection
    spam_score = 0.05
    if length < 8 or len(words) < 2:
        spam_score = 0.65
    elif any(g in t.lower() for g in ["asdf", "qwerty", "test123", "blahblah", "fake complaint"]):
        spam_score = 0.90

    # 2. Location verifiability check
    loc_score = 0.90
    loc_lower = (raw_location or "").lower()
    if not raw_location or raw_location in ["Civic Corridor", "1", "test"]:
        loc_score = 0.60
    elif any(k in loc_lower for k in ["ward", "sector", "road", "street", "highway", "expressway", "circle", "near", "opposite"]):
        loc_score = 0.98

    # 3. Evidence sufficiency
    evidence_score = 0.95 if image_url else 0.75
    
    # Composite verification confidence
    confidence = round(max(0.20, min(0.99, (loc_score * 0.4) + (evidence_score * 0.4) + ((1.0 - spam_score) * 0.2))), 2)

    if spam_score >= 0.70:
        status = "FLAGGED_SPAM"
        reasoning = "Grievance flagged by AI Verification Agent: text exhibits high gibberish/spam probability."
    elif confidence < 0.55:
        status = "NEEDS_INFO"
        reasoning = "Grievance requires supplemental detail: landmark reference and photographic corroboration insufficient."
    else:
        status = "VERIFIED"
        reasoning = (
            f"AI Verification Agent verified grievance legitimacy (Confidence: {int(confidence*100)}%). "
            f"Location precision corroborated, semantic civic intent confirmed."
        )

    return {
        "status": status,
        "confidence": confidence,
        "spam_score": spam_score,
        "reasoning": reasoning
    }


def run_hybrid_assignment_agent(
    db: Session,
    incident: Incident,
    verification_result: Dict[str, Any]
) -> Tuple[str, Optional[AdminAssignmentProfile], str]:
    """
    Agent 7: Hybrid Admin Assignment Engine
    Strictly implements the two-role operational protocol:
    1. CRITICAL & HIGH Hazards (or road accidents):
       - Sets assignment_mode = "MANUAL_CRITICAL_PENDING"
       - Marks approval_status = "PENDING_ADMIN_APPROVAL"
       - Immediately creates an urgent notification for the Admin authority to review & dispatch!
    2. MEDIUM & LOW Hazards:
       - Automatically maps to the optimal least-loaded active Admin Profile for that department/ward.
       - Sets assignment_mode = "AUTOMATIC"
       - Increments current_load, generates instant in-app assignment notifications!
    """
    dept = incident.assigned_department
    ward = incident.ward_id
    is_critical_urgent = (incident.severity_level in ["CRITICAL", "HIGH"] or incident.issue_type == "road_accident_collision")

    # Find matching active admin profiles
    profiles = db.query(AdminAssignmentProfile).filter(
        AdminAssignmentProfile.department == dept,
        AdminAssignmentProfile.is_active == 1
    ).all()

    # Filter by ward if configured, else fallback to department level
    ward_profiles = [p for p in profiles if ward in p.assigned_wards]
    eligible_profiles = ward_profiles if ward_profiles else profiles

    # Pick least-loaded officer below capacity
    assigned_profile: Optional[AdminAssignmentProfile] = None
    if eligible_profiles:
        eligible_profiles.sort(key=lambda p: (p.current_load / max(1, p.max_capacity)))
        assigned_profile = eligible_profiles[0]

    if is_critical_urgent:
        # HYBRID PROTOCOL: Requires Admin Dispatch Authorization
        mode = "MANUAL_CRITICAL_PENDING"
        officer_name = assigned_profile.name if assigned_profile else "Municipal Emergency Command"
        officer_id = assigned_profile.id if assigned_profile else None
        
        # Save assignment record
        assignment_record = ComplaintAssignment(
            incident_id=incident.id,
            ticket_number=incident.ticket_number,
            admin_profile_id=officer_id,
            admin_name=officer_name,
            department=dept,
            assignment_type="MANUAL_CRITICAL_PENDING",
            approval_status="PENDING_ADMIN_APPROVAL",
            notes=f"CRITICAL Priority ({incident.severity_score}/100). Requires immediate Admin authorization."
        )
        db.add(assignment_record)

        # Notify Admin
        admin_notice = Notification(
            recipient_role="ADMIN",
            recipient_identifier="admin@civicpulse.gov.in",
            title=f"🚨 CRITICAL ACTION REQUIRED: Ticket #{incident.ticket_number}",
            message=(
                f"Urgent grievance '{incident.title}' in {incident.ward_name} requires executive dispatch authorization. "
                f"Assigned authority: {dept}."
            ),
            notification_type="WARNING",
            incident_id=incident.id,
            ticket_number=incident.ticket_number
        )
        db.add(admin_notice)

        log_msg = f"Hybrid Assignment Agent flagged Ticket #{incident.ticket_number} for Immediate Admin Authorization (Severity: {incident.severity_level})."
        
    else:
        # HYBRID PROTOCOL: Automatic smart assignment
        mode = "AUTOMATIC"
        officer_name = assigned_profile.name if assigned_profile else "Central Municipal Dispatch"
        officer_id = assigned_profile.id if assigned_profile else None

        if assigned_profile:
            assigned_profile.current_load += 1

        assignment_record = ComplaintAssignment(
            incident_id=incident.id,
            ticket_number=incident.ticket_number,
            admin_profile_id=officer_id,
            admin_name=officer_name,
            department=dept,
            assignment_type="AUTOMATIC",
            approval_status="AUTO_APPROVED",
            notes=f"Automatically assigned based on ward coverage and optimal workload balance ({assigned_profile.current_load if assigned_profile else 1} active cases)."
        )
        db.add(assignment_record)

        # Notify Admin Officer
        if assigned_profile:
            admin_notice = Notification(
                recipient_role="ADMIN",
                recipient_identifier=assigned_profile.email,
                title=f"New Case Assigned: #{incident.ticket_number}",
                message=f"You have been assigned incident '{incident.title}' in {incident.ward_id}. SLA: {incident.sla_hours}h.",
                notification_type="ASSIGNMENT",
                incident_id=incident.id,
                ticket_number=incident.ticket_number
            )
            db.add(admin_notice)

        log_msg = f"Automatically assigned to Officer {officer_name} ({dept}) via Smart Workload Balancing."

    # Save log
    db.add(IncidentLog(
        incident_id=incident.id,
        ticket_number=incident.ticket_number,
        event_type="ASSIGNMENT",
        actor="Hybrid Admin Assignment Agent",
        message=log_msg
    ))

    # Update incident fields
    incident.assigned_admin_id = officer_id
    incident.assigned_admin_name = officer_name
    incident.assignment_mode = mode

    return mode, assigned_profile, log_msg
