import axios from 'axios';
import {
  Incident,
  TrackResponse,
  ComplaintSubmissionResponse,
  AnalyticsOverview,
  HeatmapPoint
} from '../types';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: `${apiBaseUrl}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

export const api = {
  // Citizen Ingestion Pipeline
  submitComplaint: async (data: {
    description: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    citizen_contact?: string;
    image_url?: string;
  }): Promise<ComplaintSubmissionResponse> => {
    const res = await apiClient.post<ComplaintSubmissionResponse>('/complaints/submit', data);
    return res.data;
  },

  // Real-Time Tracking
  trackComplaint: async (ticketNumber: string): Promise<TrackResponse> => {
    const res = await apiClient.get<TrackResponse>(`/complaints/track/${encodeURIComponent(ticketNumber)}`);
    return res.data;
  },

  // Admin Incidents
  getIncidents: async (params?: {
    department?: string;
    ward_id?: string;
    severity?: string;
    status?: string;
    sla_risk?: string;
    search?: string;
  }): Promise<Incident[]> => {
    const res = await apiClient.get<Incident[]>('/admin/incidents', { params });
    return res.data;
  },

  // Update Status / Field Resolution
  updateStatus: async (
    incidentId: number,
    data: {
      status: string;
      resolution_notes?: string;
      resolved_by?: string;
    }
  ): Promise<Incident> => {
    const res = await apiClient.patch<Incident>(`/admin/incidents/${incidentId}/status`, data);
    return res.data;
  },

  // Analytics & Heatmap
  getAnalyticsOverview: async (): Promise<AnalyticsOverview> => {
    const res = await apiClient.get<AnalyticsOverview>('/admin/analytics/overview');
    return res.data;
  },

  getHeatmapData: async (): Promise<HeatmapPoint[]> => {
    const res = await apiClient.get<HeatmapPoint[]>('/admin/analytics/heatmap');
    return res.data;
  },

  // Trigger Database Reseed
  seedDatabase: async (): Promise<{ message: string }> => {
    const res = await apiClient.post<{ message: string }>('/admin/seed?force=true');
    return res.data;
  },

  // ── Operations & Extensions (Agents 7, 8, 9, 10) ──
  loginAdmin: async (credentials: { email: string; password: string }): Promise<{ success: boolean; message: string; admin?: any }> => {
    const res = await apiClient.post('/operations/admin/login', credentials);
    return res.data;
  },

  createAdminProfile: async (data: {
    name: string;
    role_title: string;
    email: string;
    phone?: string;
    department: string;
    assigned_wards?: string[];
    password?: string;
    max_capacity?: number;
  }): Promise<any> => {
    const res = await apiClient.post('/operations/profiles', data);
    return res.data;
  },

  getAdminProfiles: async (): Promise<any[]> => {
    const res = await apiClient.get('/operations/profiles');
    return res.data;
  },

  approveCriticalAssignment: async (data: { incident_id: number; approved_by?: string; target_admin_id?: number; approval_notes?: string }): Promise<Incident> => {
    const res = await apiClient.post<Incident>('/operations/assignment/approve', data);
    return res.data;
  },

  reassignIncident: async (data: { incident_id: number; target_admin_id: number; reassigned_by?: string; reason: string }): Promise<Incident> => {
    const res = await apiClient.post<Incident>('/operations/assignment/reassign', data);
    return res.data;
  },

  verificationAction: async (data: { incident_id: number; action: string; reviewed_by?: string; review_notes?: string }): Promise<Incident> => {
    const res = await apiClient.post<Incident>('/operations/verification/action', data);
    return res.data;
  },

  updateWorkProgress: async (data: { incident_id: number; progress_percentage: number; work_notes: string; updated_by?: string; mark_resolved?: boolean }): Promise<Incident> => {
    const res = await apiClient.post<Incident>('/operations/progress/update', data);
    return res.data;
  },

  getNotifications: async (role: 'CITIZEN' | 'ADMIN' = 'CITIZEN', unreadOnly: boolean = false): Promise<any[]> => {
    const res = await apiClient.get('/operations/notifications', { params: { role, unread_only: unreadOnly } });
    return res.data;
  },

  markNotificationRead: async (id: number): Promise<{ status: string }> => {
    const res = await apiClient.patch(`/operations/notifications/${id}/read`);
    return res.data;
  },

  markAllNotificationsRead: async (role: 'CITIZEN' | 'ADMIN' = 'ADMIN'): Promise<{ status: string }> => {
    const res = await apiClient.post('/operations/notifications/mark-all-read', null, { params: { role } });
    return res.data;
  },

  getAiExecutiveSummary: async (): Promise<any> => {
    const res = await apiClient.get('/operations/analytics/ai-summary');
    return res.data;
  },

  getSmsLogs: async (role?: 'CITIZEN' | 'ADMIN', ticketNumber?: string): Promise<any[]> => {
    const res = await apiClient.get('/operations/sms/logs', { params: { role, ticket_number: ticketNumber } });
    return res.data;
  }
};
