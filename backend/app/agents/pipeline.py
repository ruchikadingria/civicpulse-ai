import uuid
import json
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session

from ..models import Incident, IncidentLog, Notification
from ..schemas import ComplaintSubmissionRequest, ComplaintSubmissionResponse, AgentPipelineStep, IncidentResponse
from .understanding_agent import run_understanding_agent
from .location_agent import run_location_agent
from .clustering_agent import find_duplicate_cluster, merge_into_cluster
from .severity_agent import calculate_priority_severity
from .dynamic_severity_agent import calculate_dynamic_severity
from .verification_assignment_agent import run_verification_agent, run_hybrid_assignment_agent
from .routing_agent import route_department
from .sla_agent import assign_sla
from ..services.sms_service import notify_admin_task_allocated, dispatch_sms

def generate_ticket_number() -> str:
    # Generates a professional city ticket ID, e.g., CP-2026-7842
    short_id = uuid.uuid4().hex[:6].upper()
    return f"CP-2026-{short_id}"

def build_incident_response(
    inc: Incident,
    vision_analysis: Optional[dict] = None,
    emergency_contacts: Optional[list] = None
) -> IncidentResponse:
    now = datetime.now(timezone.utc)
    
    # Handle timezone-naive vs timezone-aware comparisons cleanly
    deadline = inc.sla_deadline
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    
    time_remaining_seconds = (deadline - now).total_seconds()
    is_sla_breached = (time_remaining_seconds < 0) and (inc.status != "RESOLVED")

    # If vision analysis not provided explicitly, compute if image is present
    if vision_analysis is None and inc.image_url:
        from .understanding_agent import _inspect_image_evidence
        vis = _inspect_image_evidence(inc.image_url, inc.raw_description, inc.issue_type)
        if vis:
            vision_analysis = vis.model_dump()

    # If emergency contacts not provided explicitly, resolve if critical
    if emergency_contacts is None:
        t = (inc.raw_description or "").lower()
        if (inc.issue_type == "road_accident_collision" or 
            any(r in inc.detected_risks for r in ["traffic_collision", "emergency_medical_hazard"]) or 
            any(k in t for k in ["accident", "collision", "crash", "highway accident"])):
            emergency_contacts = [
                {"name": "Police & Highway Patrol Emergency", "number": "112", "desc": "Immediate law enforcement & crash scene control"},
                {"name": "National Ambulance & Trauma Care", "number": "108", "desc": "Critical trauma triage & hospital ambulance dispatch"},
                {"name": "National Highway Disaster Helpline", "number": "1033", "desc": "Highway crane, towing & lane clearance"}
            ]
        elif "electrical_hazard" in inc.detected_risks or any(k in t for k in ["wire", "spark", "current"]):
            emergency_contacts = [
                {"name": "Power Grid Emergency Control", "number": "1912", "desc": "Immediate feeder de-energization"},
                {"name": "Fire & Electrical Rescue", "number": "101", "desc": "Electrical fire response"}
            ]
        elif inc.issue_type == "open_manhole":
            emergency_contacts = [
                {"name": "Municipal Disaster Control Desk", "number": "1916", "desc": "Immediate barricading unit"},
                {"name": "Police Control Room", "number": "112", "desc": "Pedestrian safety cordoning"}
            ]

    return IncidentResponse(
        id=inc.id,
        ticket_number=inc.ticket_number,
        title=inc.title,
        raw_description=inc.raw_description,
        issue_type=inc.issue_type,
        detected_risks=inc.detected_risks,
        urgency_hint=inc.urgency_hint,
        severity_score=inc.severity_score,
        severity_level=inc.severity_level,
        ward_id=inc.ward_id,
        ward_name=inc.ward_name,
        raw_location=inc.raw_location,
        latitude=inc.latitude,
        longitude=inc.longitude,
        assigned_department=inc.assigned_department,
        status=inc.status,
        escalation_level=inc.escalation_level,
        reported_by_count=inc.reported_by_count,
        citizen_contact=inc.citizen_contact,
        image_url=inc.image_url,
        sla_hours=inc.sla_hours,
        sla_deadline=inc.sla_deadline,
        created_at=inc.created_at,
        updated_at=inc.updated_at,
        resolved_at=inc.resolved_at,
        resolution_notes=inc.resolution_notes,
        resolved_by=inc.resolved_by,
        is_sla_breached=is_sla_breached,
        time_remaining_seconds=round(time_remaining_seconds, 1),
        vision_analysis=vision_analysis,
        emergency_contacts=emergency_contacts,
        verification_status=inc.verification_status or "VERIFIED",
        verification_confidence=inc.verification_confidence if inc.verification_confidence is not None else 0.92,
        verification_notes=inc.verification_notes,
        assigned_admin_name=inc.assigned_admin_name or "Central Municipal Dispatch",
        assignment_mode=inc.assignment_mode or "AUTOMATIC",
        progress_percentage=inc.progress_percentage or 0,
        work_notes=inc.work_notes,
        severity_breakdown=inc.severity_breakdown if hasattr(inc, "severity_breakdown") else {}
    )

async def execute_ingestion_pipeline(
    db: Session,
    request: ComplaintSubmissionRequest
) -> ComplaintSubmissionResponse:
    pipeline_trace = []
    
    # --- Agent 1: Complaint Understanding & Multimodal Vision Agent ---
    understanding = await run_understanding_agent(request.description, request.image_url)
    
    agent_1_output = {
        "issue_type": understanding.issue_type,
        "detected_risks": understanding.detected_risks,
        "urgency_hint": understanding.urgency_hint,
        "clean_title": understanding.clean_title
    }
    if understanding.vision_analysis:
        agent_1_output["vision_inspection"] = understanding.vision_analysis.model_dump()
    if understanding.emergency_contacts:
        agent_1_output["emergency_dispatch"] = understanding.emergency_contacts

    pipeline_trace.append(AgentPipelineStep(
        agent_name="Complaint Understanding & Vision Agent",
        action="Extracted semantic issue category, risks, visual evidence analysis, and urgency level",
        status="COMPLETED",
        output=agent_1_output
    ))
    
    # --- Agent 2: Location Intelligence Agent ---
    location_info = run_location_agent(
        raw_location=request.location,
        gps_lat=request.latitude,
        gps_lng=request.longitude
    )
    pipeline_trace.append(AgentPipelineStep(
        agent_name="Location Intelligence Agent",
        action="Parsed location string & normalized ward geofence coordinates",
        status="COMPLETED",
        output={
            "ward_id": location_info.ward_id,
            "ward_name": location_info.ward_name,
            "latitude": location_info.latitude,
            "longitude": location_info.longitude,
            "confidence": location_info.confidence_score
        }
    ))
    
    # --- Agent 3: Duplicate & Incident Clustering Node ---
    cluster_match = find_duplicate_cluster(
        db=db,
        issue_type=understanding.issue_type,
        lat=location_info.latitude,
        lng=location_info.longitude,
        radius_meters=100.0
    )
    
    if cluster_match is not None:
        parent_incident, dist_m = cluster_match
        updated_parent = merge_into_cluster(
            db=db,
            parent_incident=parent_incident,
            citizen_text=request.description,
            raw_location=location_info.normalized_address,
            citizen_contact=request.citizen_contact,
            distance_meters=dist_m
        )
        
        pipeline_trace.append(AgentPipelineStep(
            agent_name="Duplicate & Clustering Node",
            action="Matched active existing incident within 100m radius",
            status="MERGED_DUPLICATE",
            output={
                "parent_ticket": parent_incident.ticket_number,
                "distance_meters": round(dist_m, 1),
                "new_report_count": updated_parent.reported_by_count,
                "bumped_severity": updated_parent.severity_score
            }
        ))
        
        vis_dict = understanding.vision_analysis.model_dump() if understanding.vision_analysis else None
        return ComplaintSubmissionResponse(
            ticket_number=parent_incident.ticket_number,
            is_duplicate=True,
            parent_ticket=parent_incident.ticket_number,
            message=f"Your complaint was matched with an active report ({parent_incident.ticket_number}) within {round(dist_m, 1)}m. Your report has reinforced its priority!",
            incident=build_incident_response(updated_parent, vision_analysis=vis_dict, emergency_contacts=understanding.emergency_contacts),
            pipeline_trace=pipeline_trace,
            emergency_contacts=understanding.emergency_contacts
        )
    
    pipeline_trace.append(AgentPipelineStep(
        agent_name="Duplicate & Clustering Node",
        action="No spatial/semantic duplicate found within 100m. Creating new parent incident.",
        status="NEW_INCIDENT",
        output={"status": "UNIQUE_LOCATION_VERIFIED"}
    ))

    # --- Agent 7: Complaint Verification Agent ---
    verification = run_verification_agent(
        text=request.description,
        image_url=request.image_url,
        issue_type=understanding.issue_type,
        raw_location=location_info.normalized_address
    )
    pipeline_trace.append(AgentPipelineStep(
        agent_name="Complaint Verification Agent",
        action="Audited grievance authenticity, spam markers, and photographic evidence consistency",
        status="VERIFIED" if verification["status"] == "VERIFIED" else "FLAGGED",
        output={
            "verification_status": verification["status"],
            "confidence_score": verification["confidence"],
            "spam_score": verification["spam_score"],
            "reasoning": verification["reasoning"]
        }
    ))

    # --- Agent 9: Dynamic Severity and Prioritization Agent ---
    vision_boost = understanding.vision_analysis.severity_boost if understanding.vision_analysis else 0.0
    severity_score, severity_level, severity_breakdown = calculate_dynamic_severity(
        issue_type=understanding.issue_type,
        detected_risks=understanding.detected_risks,
        urgency_hint=understanding.urgency_hint,
        reported_by_count=1,
        ward_id=location_info.ward_id,
        has_photo_evidence=bool(request.image_url),
        vision_severity_boost=vision_boost
    )
    pipeline_trace.append(AgentPipelineStep(
        agent_name="Dynamic Severity & Prioritization Agent",
        action="Evaluated multi-factor risk model: base hazard, vulnerable zone, night risk, and visual proof",
        status="COMPLETED",
        output={
            "severity_score": severity_score,
            "severity_level": severity_level,
            "factor_breakdown": severity_breakdown
        }
    ))

    # --- Agent 5: Department Routing Agent ---
    department = route_department(
        issue_type=understanding.issue_type,
        detected_risks=understanding.detected_risks
    )
    pipeline_trace.append(AgentPipelineStep(
        agent_name="Department Routing Agent",
        action="Assigned accountable municipal division based on issue jurisdiction",
        status="COMPLETED",
        output={"assigned_department": department}
    ))

    # --- Agent 6: SLA & Deadline Assignment Agent ---
    now = datetime.now(timezone.utc)
    sla_hours, sla_deadline = assign_sla(severity_level, base_time=now)
    pipeline_trace.append(AgentPipelineStep(
        agent_name="SLA & Deadline Assignment Agent",
        action=f"Target SLA of {sla_hours}h assigned based on {severity_level} priority",
        status="COMPLETED",
        output={
            "sla_hours": sla_hours,
            "sla_deadline": sla_deadline.isoformat()
        }
    ))

    # Persist Incident
    ticket_num = generate_ticket_number()
    new_incident = Incident(
        ticket_number=ticket_num,
        title=understanding.clean_title,
        raw_description=request.description,
        issue_type=understanding.issue_type,
        detected_risks_json=json.dumps(understanding.detected_risks),
        urgency_hint=understanding.urgency_hint,
        severity_score=severity_score,
        severity_level=severity_level,
        ward_id=location_info.ward_id,
        ward_name=location_info.ward_name,
        raw_location=location_info.normalized_address,
        latitude=location_info.latitude,
        longitude=location_info.longitude,
        assigned_department=department,
        status="SUBMITTED",
        escalation_level=0,
        reported_by_count=1,
        citizen_contact=request.citizen_contact,
        image_url=request.image_url,
        sla_hours=sla_hours,
        sla_deadline=sla_deadline,
        created_at=now,
        updated_at=now,
        verification_status=verification["status"],
        verification_confidence=verification["confidence"],
        verification_notes=verification["reasoning"],
        progress_percentage=0,
        severity_breakdown_json=json.dumps(severity_breakdown)
    )
    db.add(new_incident)
    db.flush()

    # --- Agent 7 (Part 2): Hybrid Admin Assignment Protocol ---
    assignment_mode, assigned_officer, assign_msg = run_hybrid_assignment_agent(
        db=db,
        incident=new_incident,
        verification_result=verification
    )
    pipeline_trace.append(AgentPipelineStep(
        agent_name="Hybrid Admin Assignment Agent",
        action=(
            "Flagged for Immediate Admin Dispatch Authorization (High/Critical)"
            if assignment_mode == "MANUAL_CRITICAL_PENDING"
            else f"Auto-assigned to {assigned_officer.name if assigned_officer else 'Dispatch'} via workload balance"
        ),
        status="PENDING_APPROVAL" if assignment_mode == "MANUAL_CRITICAL_PENDING" else "AUTO_ASSIGNED",
        output={
            "assignment_mode": assignment_mode,
            "assigned_officer": assigned_officer.name if assigned_officer else "Central Dispatch",
            "department": department,
            "assignment_status": "PENDING_ADMIN_APPROVAL" if assignment_mode == "MANUAL_CRITICAL_PENDING" else "CONFIRMED"
        }
    ))

    # --- Agent 10: In-App Citizen Notification Dispatch ---
    citizen_notice = Notification(
        recipient_role="CITIZEN",
        recipient_identifier=request.citizen_contact or "citizen",
        title=f"Grievance Ingested: #{new_incident.ticket_number}",
        message=(
            f"Your report '{new_incident.title}' has been logged ({verification['status']}) "
            f"and assigned to {department}. Targeted SLA: {sla_hours} hours."
        ),
        notification_type="SUBMISSION",
        incident_id=new_incident.id,
        ticket_number=new_incident.ticket_number,
        created_at=now
    )
    db.add(citizen_notice)

    # Telecom Mobile SMS Dispatches
    # 1. SMS to Citizen confirming receipt and SLA
    dispatch_sms(
        db=db,
        recipient_role="CITIZEN",
        recipient_name="Citizen",
        phone_number=request.citizen_contact,
        message=(
            f"[CIVICPULSE GOV] Received: Your Grievance #{new_incident.ticket_number} ('{new_incident.title}') "
            f"has been verified & dispatched to {department}. Target SLA: {sla_hours}h. "
            f"Track live at civicpulse.gov.in/track/{new_incident.ticket_number}"
        ),
        ticket_number=new_incident.ticket_number,
        dispatch_type="SUBMISSION"
    )

    # 2. SMS to Admin Officer if task is alloted
    if assigned_officer:
        notify_admin_task_allocated(
            db=db,
            admin_name=assigned_officer.name,
            admin_phone=assigned_officer.phone,
            ticket_number=new_incident.ticket_number,
            title=new_incident.title,
            ward_name=new_incident.ward_name,
            department=new_incident.assigned_department,
            sla_hours=new_incident.sla_hours,
            severity=new_incident.severity_level
        )

    # Initial Audit Log
    initial_log = IncidentLog(
        incident_id=new_incident.id,
        ticket_number=new_incident.ticket_number,
        event_type="CREATED",
        actor="CivicPulse Multi-Agent Pipeline",
        message=(
            f"Ticket {new_incident.ticket_number} created and dispatched to {department}. "
            f"Priority: {severity_level} ({severity_score:.1f}/100). SLA: {sla_hours} hours. "
            f"Assignment: {assignment_mode} ({new_incident.assigned_admin_name})."
        ),
        metadata_json=json.dumps({
            "detected_risks": understanding.detected_risks,
            "ward": location_info.ward_id,
            "assignment_mode": assignment_mode,
            "verification_status": verification["status"]
        }),
        timestamp=now
    )
    db.add(initial_log)
    db.commit()
    db.refresh(new_incident)

    vis_dict = understanding.vision_analysis.model_dump() if understanding.vision_analysis else None
    return ComplaintSubmissionResponse(
        ticket_number=new_incident.ticket_number,
        is_duplicate=False,
        parent_ticket=None,
        message=f"Grievance successfully registered with Ticket #{new_incident.ticket_number}",
        incident=build_incident_response(new_incident, vision_analysis=vis_dict, emergency_contacts=understanding.emergency_contacts),
        pipeline_trace=pipeline_trace,
        emergency_contacts=understanding.emergency_contacts
    )
