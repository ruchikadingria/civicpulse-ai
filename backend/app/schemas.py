from datetime import datetime, timezone
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field, ConfigDict

class ComplaintSubmissionRequest(BaseModel):
    description: str = Field(..., min_length=4, description="Detailed text of the citizen grievance")
    location: Optional[str] = Field(None, description="Informal or landmark location, e.g., 'Near Sector 14 market'")
    latitude: Optional[float] = Field(None, description="Direct GPS Latitude coordinate")
    longitude: Optional[float] = Field(None, description="Direct GPS Longitude coordinate")
    citizen_contact: Optional[str] = Field(None, description="Citizen email or phone number for status SMS/updates")
    image_url: Optional[str] = Field(None, description="Optional photo URL or base64 preview")
    image_name: Optional[str] = Field(None, description="Optional original filename of the photo attachment")

class AgentPipelineStep(BaseModel):
    agent_name: str
    action: str
    status: str
    output: Dict[str, Any]

class IncidentLogResponse(BaseModel):
    id: int
    ticket_number: str
    event_type: str
    actor: str
    message: str
    timestamp: datetime
    metadata: Optional[Dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)

class IncidentResponse(BaseModel):
    id: int
    ticket_number: str
    title: str
    raw_description: str
    issue_type: str
    detected_risks: List[str] = []
    urgency_hint: str
    severity_score: float
    severity_level: str
    ward_id: str
    ward_name: str
    raw_location: str
    latitude: float
    longitude: float
    assigned_department: str
    status: str
    escalation_level: int
    reported_by_count: int
    citizen_contact: Optional[str] = None
    image_url: Optional[str] = None
    sla_hours: int
    sla_deadline: datetime
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    resolved_by: Optional[str] = None
    is_sla_breached: bool = False
    time_remaining_seconds: float = 0.0
    vision_analysis: Optional[Dict[str, Any]] = None
    emergency_contacts: Optional[List[Dict[str, str]]] = None
    
    # Extensions for Agents 7, 8, 9, 10
    verification_status: str = "VERIFIED"
    verification_confidence: float = 0.92
    verification_notes: Optional[str] = None
    assigned_admin_name: Optional[str] = "Central Municipal Dispatch"
    assignment_mode: str = "AUTOMATIC"
    progress_percentage: int = 0
    work_notes: Optional[str] = None
    severity_breakdown: Optional[Dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)

class ComplaintSubmissionResponse(BaseModel):
    ticket_number: str
    is_duplicate: bool
    parent_ticket: Optional[str] = None
    message: str
    incident: IncidentResponse
    pipeline_trace: List[AgentPipelineStep]
    emergency_contacts: Optional[List[Dict[str, str]]] = None

class DuplicateReportResponse(BaseModel):
    id: int
    ticket_number: str
    description: str
    raw_location: Optional[str] = None
    distance_meters: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class TrackResponse(BaseModel):
    incident: IncidentResponse
    logs: List[IncidentLogResponse]
    duplicate_count: int
    duplicate_reports: List[DuplicateReportResponse] = []

class StatusUpdateRequest(BaseModel):
    status: str = Field(..., description="IN_PROGRESS, RESOLVED, or ESCALATED")
    resolution_notes: Optional[str] = None
    resolved_by: Optional[str] = "Field Officer"

class WorkProgressUpdateRequest(BaseModel):
    incident_id: int
    progress_percentage: int = Field(..., ge=0, le=100)
    work_notes: str
    updated_by: Optional[str] = "Field Engineer / Operations Admin"
    mark_resolved: bool = False

class AdminAssignmentProfileResponse(BaseModel):
    id: int
    name: str
    role_title: str
    email: str
    phone: str
    department: str
    assigned_wards: List[str]
    current_load: int
    max_capacity: int
    is_active: int

    model_config = ConfigDict(from_attributes=True)

class AdminLoginRequest(BaseModel):
    email: str = Field(..., description="Gmail or government officer email")
    password: str = Field(..., description="Admin login password")

class AdminLoginResponse(BaseModel):
    success: bool
    message: str
    admin: Optional[AdminAssignmentProfileResponse] = None

class CreateAdminProfileRequest(BaseModel):
    name: str = Field(..., min_length=2, description="Officer's full Indian name (e.g., Er. Ramesh Kulkarni)")
    role_title: str = Field(..., description="Official title (e.g., Executive Engineer)")
    email: str = Field(..., description="Official email address")
    phone: Optional[str] = "+91 98000 00000"
    department: str = Field(..., description="Assigned municipal department")
    assigned_wards: List[str] = Field(default_factory=lambda: ["Ward-01", "Ward-02"])
    max_capacity: int = 20
    password: Optional[str] = "admin123"

class CriticalApprovalRequest(BaseModel):
    incident_id: int
    approved_by: str = "Municipal Executive Admin"
    target_admin_id: Optional[int] = None
    approval_notes: Optional[str] = "Critical hazard authorized for immediate emergency dispatch."

class ReassignRequest(BaseModel):
    incident_id: int
    target_admin_id: int
    reassigned_by: str = "Operations Supervisor"
    reason: str

class VerificationActionRequest(BaseModel):
    incident_id: int
    action: str = Field(..., description="APPROVE, REJECT, or NEEDS_INFO")
    reviewed_by: str = "Municipal Verification Desk"
    review_notes: Optional[str] = None

class NotificationResponse(BaseModel):
    id: int
    recipient_role: str
    recipient_identifier: Optional[str]
    title: str
    message: str
    notification_type: str
    incident_id: Optional[int]
    ticket_number: Optional[str]
    is_read: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AiExecutiveSummaryResponse(BaseModel):
    executive_overview: str
    civic_health_index: float
    critical_hotspots: List[Dict[str, Any]]
    department_bottlenecks: List[Dict[str, Any]]
    strategic_recommendations: List[str]
    generated_at: datetime
    model_provider: str = "Gemini AI & Cognitive Analytics Agent"

class HeatmapPoint(BaseModel):
    lat: float
    lng: float
    weight: float
    title: str
    ticket_number: str
    severity_level: str
    issue_type: str
    ward_id: str

class AnalyticsOverviewResponse(BaseModel):
    total_incidents: int
    active_incidents: int
    resolved_incidents: int
    sla_breached_count: int
    escalated_count: int
    resolution_rate: float
    avg_resolution_time_hours: float
    city_efficiency_score: float
    issue_distribution: List[Dict[str, Any]]
    department_metrics: List[Dict[str, Any]]
    ward_efficiency: List[Dict[str, Any]]
    weekly_trend: List[Dict[str, Any]]


class SmsDispatchResponse(BaseModel):
    id: int
    recipient_role: str
    recipient_name: str
    phone_number: str
    message: str
    ticket_number: Optional[str] = None
    dispatch_type: str
    status: str
    gateway_id: Optional[str] = None
    sent_at: datetime

    class Config:
        from_attributes = True

