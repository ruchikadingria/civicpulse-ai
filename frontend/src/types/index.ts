export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'SUBMITTED' | 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED';

export interface Incident {
  id: number;
  ticket_number: string;
  title: string;
  raw_description: string;
  issue_type: string;
  detected_risks: string[];
  urgency_hint: string;
  severity_score: number;
  severity_level: SeverityLevel;
  ward_id: string;
  ward_name: string;
  raw_location: string;
  latitude: number;
  longitude: number;
  assigned_department: string;
  status: IncidentStatus;
  escalation_level: number;
  reported_by_count: number;
  citizen_contact?: string | null;
  image_url?: string | null;
  sla_hours: number;
  sla_deadline: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
  resolution_notes?: string | null;
  resolved_by?: string | null;
  is_sla_breached: boolean;
  time_remaining_seconds: number;
  vision_analysis?: VisionAnalysis | null;
  emergency_contacts?: EmergencyContact[] | null;
  
  // Extensions for Agents 7, 8, 9, 10
  verification_status?: string;
  verification_confidence?: number;
  verification_notes?: string | null;
  assigned_admin_id?: number | null;
  assigned_admin_name?: string | null;
  assignment_mode?: string;
  progress_percentage?: number;
  work_notes?: string | null;
  severity_breakdown?: Record<string, any> | null;
  severity_breakdown_json?: string | null;
}

export interface AdminAssignmentProfile {
  id: number;
  name: string;
  role_title: string;
  email: string;
  phone: string;
  department: string;
  assigned_wards: string[];
  current_load: number;
  max_capacity: number;
  is_active: number;
}

export interface Notification {
  id: number;
  recipient_role: 'CITIZEN' | 'ADMIN';
  recipient_identifier?: string | null;
  title: string;
  message: string;
  notification_type: 'SUBMISSION' | 'VERIFICATION' | 'ASSIGNMENT' | 'PROGRESS' | 'WARNING' | 'ESCALATION' | 'RESOLUTION' | 'SMS_DISPATCH';
  incident_id?: number | null;
  ticket_number?: string | null;
  is_read: number;
  created_at: string;
}

export interface SmsDispatch {
  id: number;
  recipient_role: 'ADMIN' | 'CITIZEN';
  recipient_name: string;
  phone_number: string;
  message: string;
  ticket_number?: string | null;
  dispatch_type: 'TASK_ALLOCATION' | 'PROGRESS_UPDATE' | 'RESOLUTION' | 'URGENT_DISPATCH' | 'SUBMISSION';
  status: string;
  gateway_id?: string | null;
  sent_at: string;
}

export interface AiExecutiveSummary {
  executive_overview: string;
  civic_health_index: number;
  critical_hotspots: Array<{ ward_id: string; ward_name: string; total: number; active: number; critical: number }>;
  department_bottlenecks: Array<{ department: string; total: number; active: number; resolved: number; escalated: number }>;
  strategic_recommendations: string[];
  generated_at: string;
  model_provider: string;
}

export interface EmergencyContact {
  name: string;
  number: string;
  desc?: string;
}

export interface VisionAnalysis {
  scene_type: string;
  detected_visual_entities: string[];
  visual_hazard_confirmed: boolean;
  severity_boost: number;
  scene_description: string;
  confidence: number;
}

export interface IncidentLog {
  id: number;
  ticket_number: string;
  event_type: string;
  actor: string;
  message: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface AgentPipelineStep {
  agent_name: string;
  action: string;
  status: string;
  output: Record<string, any>;
}

export interface ComplaintSubmissionResponse {
  ticket_number: string;
  is_duplicate: boolean;
  parent_ticket?: string | null;
  message: string;
  incident: Incident;
  pipeline_trace: AgentPipelineStep[];
  emergency_contacts?: EmergencyContact[] | null;
}

export interface DuplicateReport {
  id: number;
  ticket_number: string;
  description: string;
  raw_location?: string | null;
  distance_meters: number;
  created_at: string;
}

export interface TrackResponse {
  incident: Incident;
  logs: IncidentLog[];
  duplicate_count: number;
  duplicate_reports?: DuplicateReport[];
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  weight: number;
  title: string;
  ticket_number: string;
  severity_level: SeverityLevel;
  issue_type: string;
  ward_id: string;
}

export interface DepartmentMetric {
  department: string;
  total: number;
  active: number;
  resolved: number;
  breaches: number;
  avg_speed_hours: number;
  target_sla_avg: number;
}

export interface WardEfficiency {
  ward_id: string;
  ward_name: string;
  total: number;
  resolved: number;
  breaches: number;
  efficiency_score: number;
}

export interface AnalyticsOverview {
  total_incidents: number;
  active_incidents: number;
  resolved_incidents: number;
  sla_breached_count: number;
  escalated_count: number;
  resolution_rate: number;
  avg_resolution_time_hours: number;
  city_efficiency_score: number;
  issue_distribution: { issue_type: string; count: number; key: string }[];
  department_metrics: DepartmentMetric[];
  ward_efficiency: WardEfficiency[];
  weekly_trend: { day: string; submitted: number; resolved: number }[];
}
