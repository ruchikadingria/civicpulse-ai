import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { ComplaintForm } from './components/citizen/ComplaintForm';
import { SubmissionStepper } from './components/citizen/SubmissionStepper';
import { TrackingModal } from './components/citizen/TrackingModal';
import { KpiBar } from './components/dashboard/KpiBar';
import { CityMap } from './components/dashboard/CityMap';
import { IncidentTable } from './components/dashboard/IncidentTable';
import { ResolutionModal } from './components/dashboard/ResolutionModal';
import { GovernanceCharts } from './components/dashboard/GovernanceCharts';
import { AdminLoginModal } from './components/admin/AdminLoginModal';
import { AddAdminModal } from './components/admin/AddAdminModal';
import { api } from './services/api';
import type { 
  Incident, 
  ComplaintSubmissionResponse, 
  AnalyticsOverview, 
  HeatmapPoint,
  Notification,
  AdminAssignmentProfile,
  AiExecutiveSummary
} from './types';
import { 
  CheckCircle2, 
  Search,
  ShieldCheck,
  Zap,
  Users,
  AlertTriangle,
  BrainCircuit,
  ShieldAlert,
  Award,
  FileText,
  Check,
  ArrowRight,
  TrendingUp,
  MapPin,
  Clock,
  Wrench,
  UserPlus,
  UserCheck,
  LogOut,
  Send,
  Building2,
  Filter,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export const App: React.FC = () => {
  // Theme state: defaults to 'light', remembers choice in localStorage
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('civicpulse-theme');
    return (saved === 'dark' || saved === 'light') ? saved : 'light';
  });

  const [currentTab, setCurrentTab] = useState<'citizen' | 'dashboard' | 'track'>('citizen');
  const [userRole, setUserRole] = useState<'citizen' | 'admin'>('citizen');
  
  // Admin Authentication State
  const [adminUser, setAdminUser] = useState<{ id?: number; name: string; email: string; role_title?: string } | null>(() => {
    try {
      const saved = localStorage.getItem('civicpulse_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAddAdminModalOpen, setIsAddAdminModalOpen] = useState(false);

  // State for Issue Allocation Dropdowns (ticket_id -> selected_officer_id)
  const [selectedOfficerForTicket, setSelectedOfficerForTicket] = useState<Record<number, number>>({});
  const [allocationFilterDept, setAllocationFilterDept] = useState<string>('ALL');
  const [allocationSearch, setAllocationSearch] = useState<string>('');

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<AdminAssignmentProfile[]>([]);
  const [aiSummary, setAiSummary] = useState<AiExecutiveSummary | null>(null);
  const [loadingAiSummary, setLoadingAiSummary] = useState(false);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [heatmapPoints, setHeatmapPoints] = useState<HeatmapPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Submission & Stepper State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionResponse, setSubmissionResponse] = useState<ComplaintSubmissionResponse | null>(null);
  
  // Inspect / Resolution Modal
  const [inspectIncident, setInspectIncident] = useState<Incident | null>(null);

  // Tracking Ticket ID
  const [trackTicketNumber, setTrackTicketNumber] = useState<string>('');
  const [myTickets, setMyTickets] = useState<Array<{ ticket: string; title: string; status?: string; timestamp?: string }>>([]);

  // Load user's live submitted tickets
  useEffect(() => {
    try {
      const raw = localStorage.getItem('civicpulse_my_tickets');
      if (raw) setMyTickets(JSON.parse(raw));
    } catch (e) {
      console.error(e);
    }
  }, [submissionResponse]);

  // Mode Switch: Live Dynamic vs Demo Showcase Mode
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  // Reseed State
  const [isReseeding, setIsReseeding] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Synchronize theme with HTML document class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('civicpulse-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch Dashboard & Incidents Data
  const loadData = useCallback(async () => {
    try {
      const roleParam = userRole === 'admin' ? 'ADMIN' : 'CITIZEN';
      const [incidentsData, analyticsData, heatmapData, notifs, profiles] = await Promise.all([
        api.getIncidents(),
        api.getAnalyticsOverview(),
        api.getHeatmapData(),
        api.getNotifications(roleParam),
        api.getAdminProfiles()
      ]);
      setIncidents(incidentsData);
      setAnalytics(analyticsData);
      setHeatmapPoints(heatmapData);
      setNotifications(notifs);
      setAdminProfiles(profiles);
    } catch (err) {
      console.error("Failed to load CivicPulse data:", err);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  const loadAiSummary = useCallback(async () => {
    setLoadingAiSummary(true);
    try {
      const res = await api.getAiExecutiveSummary();
      setAiSummary(res.executive_summary || res);
    } catch (e) {
      console.error("Failed to fetch AI executive summary:", e);
    } finally {
      setLoadingAiSummary(false);
    }
  }, []);

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const roleParam = userRole === 'admin' ? 'ADMIN' : 'CITIZEN';
      await api.markAllNotificationsRead(roleParam);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch (e) {
      console.error(e);
    }
  };


  // Admin Switch & Auth Handlers
  const handleOpenAdminLogin = () => {
    if (adminUser) {
      setUserRole('admin');
      setCurrentTab('dashboard');
    } else {
      setIsLoginModalOpen(true);
    }
  };

  const handleAdminLoginSuccess = (user: any) => {
    setAdminUser(user);
    localStorage.setItem('civicpulse_admin_user', JSON.stringify(user));
    setUserRole('admin');
    setCurrentTab('dashboard');
    showToast(`Authenticated as ${user.name || user.email}! Welcome to Admin Console.`);
    loadAiSummary();
  };

  const handleAdminLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('civicpulse_admin_user');
    setUserRole('citizen');
    setCurrentTab('citizen');
    showToast("Logged out of Admin Mode. Switched to Citizen View.");
  };

  const handleAdminAdded = (newAdmin: AdminAssignmentProfile) => {
    setAdminProfiles(prev => [newAdmin, ...prev]);
    showToast(`Government Officer ${newAdmin.name} added to roster!`);
  };

  // Assign an issue, using the same action for routine and approval-required cases.
  const handleAssignIssue = async (incidentId: number, currentOfficerId?: number | null, needsApproval = false) => {
    const targetOfficerId = selectedOfficerForTicket[incidentId] || currentOfficerId || undefined;
    if (!targetOfficerId) {
      alert("Choose an officer before assigning this issue.");
      return;
    }
    const targetOfficer = adminProfiles.find(p => p.id === targetOfficerId);

    try {
      if (needsApproval) {
        await api.approveCriticalAssignment({
          incident_id: incidentId,
          target_admin_id: targetOfficerId,
          approved_by: adminUser?.name || "Municipal Administrator",
          approval_notes: "Administrative officer dispatch authorized."
        });
      } else {
      await api.reassignIncident({
        incident_id: incidentId,
        target_admin_id: targetOfficerId,
        reassigned_by: adminUser?.name || "Municipal Administrator",
        reason: "Assigned to selected officer"
      });
      }
      showToast(`Issue assigned to ${targetOfficer?.name || "the selected officer"}.`);
      await loadData();
    } catch (e: any) {
      alert(e.response?.data?.detail || "Failed to assign issue.");
    }
  };

  useEffect(() => {
    loadData();
    if (userRole === 'admin') {
      loadAiSummary();
    }
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, [loadData, userRole, loadAiSummary]);

  // Handle Citizen Complaint Submission
  const handleComplaintSubmit = async (data: {
    description: string;
    location: string;
    latitude?: number;
    longitude?: number;
    citizen_contact?: string;
    image_url?: string;
  }) => {
    setIsSubmitting(true);
    setSubmissionResponse(null);
    try {
      if (isDemoMode) {
        await new Promise(r => setTimeout(r, 900));
      }
      const res = await api.submitComplaint(data);
      setSubmissionResponse(res);

      const submittedTicket = res.ticket_number || res.parent_ticket || '';
      if (submittedTicket) {
        setTrackTicketNumber(submittedTicket);
        try {
          localStorage.setItem('civicpulse_last_ticket', submittedTicket);
          const raw = localStorage.getItem('civicpulse_my_tickets');
          const existing = raw ? JSON.parse(raw) : [];
          const updated = [
            {
              ticket: submittedTicket,
              title: res.incident?.title || data.description.slice(0, 40),
              status: res.incident?.status || 'SUBMITTED',
              timestamp: new Date().toISOString()
            },
            ...existing.filter((item: any) => item.ticket !== submittedTicket)
          ].slice(0, 8);
          localStorage.setItem('civicpulse_my_tickets', JSON.stringify(updated));
        } catch (e) {
          console.error("Failed to save ticket to localStorage:", e);
        }
      }

      showToast(res.is_duplicate 
        ? `Duplicate report matched and clustered into #${res.parent_ticket}` 
        : `Complaint submitted. Ticket #${res.ticket_number}.`);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to submit grievance. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Status Update from Resolution Modal
  const handleStatusUpdated = async (updated: Incident) => {
    showToast(`Ticket #${updated.ticket_number} marked ${updated.status}.`);
    setIncidents(prev => prev.map(i => i.id === updated.id ? updated : i));
    await loadData();
  };

  // Handle Reseed Demo Data
  const handleReseed = async () => {
    setIsReseeding(true);
    try {
      await api.seedDatabase();
      showToast("Database successfully re-seeded with realistic mock incidents!");
      await loadData();
      if (userRole === 'admin') await loadAiSummary();
    } catch (err) {
      alert("Failed to reseed database.");
    } finally {
      setIsReseeding(false);
    }
  };

  const handleOpenTrack = (ticketNumber: string) => {
    setTrackTicketNumber(ticketNumber);
    setCurrentTab('track');
  };

  const activeCount = analytics?.active_incidents || incidents.filter(i => i.status !== 'RESOLVED').length;
  const breachedCount = analytics?.sla_breached_count || incidents.filter(i => i.is_sla_breached).length;

  // Filtered incidents for allocation console
  const allocationIncidents = incidents.filter(inc => {
    if (allocationFilterDept !== 'ALL' && inc.assigned_department !== allocationFilterDept) return false;
    if (allocationSearch.trim()) {
      const q = allocationSearch.toLowerCase();
      const match = inc.ticket_number.toLowerCase().includes(q) ||
                    inc.title.toLowerCase().includes(q) ||
                    inc.raw_location.toLowerCase().includes(q) ||
                    (inc.assigned_admin_name || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
  const myAssignedIncidents = userRole === 'admin' && adminUser?.id
    ? incidents.filter(inc => inc.assigned_admin_id === adminUser.id)
    : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white dark:bg-sky-950 dark:text-sky-100 dark:border dark:border-sky-800 shadow-lg text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-sky-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Navbar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        activeCount={activeCount}
        breachedCount={breachedCount}
        onReseed={handleReseed}
        isReseeding={isReseeding}
        theme={theme}
        onToggleTheme={toggleTheme}
        userRole={userRole}
        onToggleRole={(role) => {
          if (role === 'admin') {
            handleOpenAdminLogin();
          } else {
            setUserRole('citizen');
            setCurrentTab('citizen');
          }
        }}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        adminUser={adminUser}
        onOpenAdminLogin={handleOpenAdminLogin}
        onAdminLogout={handleAdminLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* VIEW 1: CITIZEN REPORTING PORTAL */}
        {currentTab === 'citizen' && (
          <div className="space-y-6">
            
            {/* Clean Hero Header */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  Civic Grievance Redressal
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-['Outfit'] mt-0.5">
                  Report an Issue & Track Resolution
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mt-1">
                  Report potholes, overflowing garbage, water leaks, damaged streetlights, and other local issues. Receive a reference number and follow updates as your complaint is handled.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentTab('track')}
                  className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition active:scale-95 shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Track Existing Ticket</span>
                </button>
                <button
                  onClick={handleOpenAdminLogin}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-xs"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Mode</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              
              {/* Left Column: Reporting Form (7 cols) */}
              <div className="lg:col-span-7">
                <ComplaintForm
                  onSubmit={handleComplaintSubmit}
                  isLoading={isSubmitting}
                  isDemoMode={isDemoMode}
                />
              </div>

              {/* Right Column: Submission Stepper / Explainer (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                {(isSubmitting || submissionResponse) ? (
                  <SubmissionStepper
                    isLoading={isSubmitting}
                    response={submissionResponse}
                    onTrack={handleOpenTrack}
                    onReset={() => setSubmissionResponse(null)}
                  />
                ) : (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
                    <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          How CivicPulse Redressal Works
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          What happens after you report
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          1
                        </span>
                        <div>
                          <strong className="text-slate-900 dark:text-slate-100 block">Your report is reviewed</strong>
                          <span className="text-slate-500 dark:text-slate-400 text-[11px]">We record the issue details and location so the right team can respond.</span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          2
                        </span>
                        <div>
                          <strong className="text-slate-900 dark:text-slate-100 block">Related reports are grouped</strong>
                          <span className="text-slate-500 dark:text-slate-400 text-[11px]">Reports about the same nearby issue may be grouped to help the response team coordinate work.</span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          3
                        </span>
                        <div>
                          <strong className="text-slate-900 dark:text-slate-100 block">Sent to the relevant department</strong>
                          <span className="text-slate-500 dark:text-slate-400 text-[11px]">Your complaint is assigned to the municipal team responsible for that type of issue.</span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          4
                        </span>
                        <div>
                          <strong className="text-slate-900 dark:text-slate-100 block">Track progress</strong>
                          <span className="text-slate-500 dark:text-slate-400 text-[11px]">Use your reference number to check the latest status and resolution updates.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Live Submitted Tickets Tracker for Citizens in Current Session */}
                {myTickets.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3 transition-colors">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Your Active Grievances ({myTickets.length})
                        </h4>
                      </div>
                      <button 
                        onClick={() => setCurrentTab('track')}
                        className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold hover:underline"
                      >
                        Track All
                      </button>
                    </div>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {myTickets.map((t, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs hover:border-sky-300 transition">
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-sky-600 dark:text-sky-400 block text-[11px]">{t.ticket}</span>
                            <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate font-medium">{t.title}</p>
                          </div>
                          <button
                            onClick={() => handleOpenTrack(t.ticket)}
                            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[10px] shrink-0 transition shadow-xs"
                          >
                            Track
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* VIEW 2: SMART CITY OPERATIONS DASHBOARD (Admin Console - Focused on Analytics & Summarization + Issue Allocation) */}
        {currentTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Admin Header Banner with Officer Profile & Add Admin Action */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    Municipal Administration Console
                  </span>
                  <span className="text-xs text-slate-400">&bull;</span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center space-x-1">
                    <UserCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Logged In: <strong>{adminUser?.name || 'Municipal Admin'}</strong> ({adminUser?.email || 'admin@civicpulse.gov.in'})</span>
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-['Outfit']">
                  Service Overview & Issue Assignment
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Review reported issues, service performance, and staff assignments.
                </p>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddAdminModalOpen(true)}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition active:scale-95 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Add New Admin</span>
                </button>

                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span>Citizen View</span>
                </button>
              </div>
            </div>

            {/* Tickets assigned to the signed-in officer */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">My assigned tickets</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Track your cases and update field progress.</p>
                </div>
                <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                  {myAssignedIncidents.length} {myAssignedIncidents.length === 1 ? 'ticket' : 'tickets'}
                </span>
              </div>

              {myAssignedIncidents.length === 0 ? (
                <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  No tickets are assigned to {adminUser?.name || 'this account'} yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-slate-50 font-semibold text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2.5">Ticket</th>
                        <th className="px-3 py-2.5">Location</th>
                        <th className="px-3 py-2.5">Priority</th>
                        <th className="px-3 py-2.5">Status & progress</th>
                        <th className="px-3 py-2.5 text-right">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {myAssignedIncidents.map(inc => (
                        <tr key={inc.id} className="hover:bg-slate-50 dark:hover:bg-slate-850">
                          <td className="px-3 py-3">
                            <span className="block font-mono font-bold text-sky-600 dark:text-sky-400">{inc.ticket_number}</span>
                            <span className="mt-0.5 block max-w-xs font-medium text-slate-800 dark:text-slate-200">{inc.title}</span>
                          </td>
                          <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                            <span className="block font-semibold">{inc.ward_name || inc.ward_id}</span>
                            <span>{inc.raw_location}</span>
                          </td>
                          <td className="px-3 py-3 font-semibold">{inc.severity_level}</td>
                          <td className="px-3 py-3">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">{inc.status}</span>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                <div className="h-full rounded-full bg-sky-500" style={{ width: `${inc.progress_percentage || 0}%` }} />
                              </div>
                              <span className="text-[10px] font-mono text-slate-500">{inc.progress_percentage || 0}%</span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button type="button" onClick={() => setInspectIncident(inc)} className="rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-500">
                              Update progress
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <CityMap
              incidents={myAssignedIncidents}
              heatmapPoints={[]}
              onSelectIncident={inc => setInspectIncident(inc)}
              theme={theme}
            />

            {/* 1. TOP KPI METRICS BAR */}
            <KpiBar analytics={analytics} loading={loading} />

            {/* Service performance summary */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shadow-xs">
                    <BrainCircuit className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                      <span>Service Performance Summary</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-bold">
                        Current service data
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      A summary of complaint trends, response times, and areas that may need attention.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={loadAiSummary}
                  disabled={loadingAiSummary}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-300 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAiSummary ? 'animate-spin' : ''}`} />
                  <span>{loadingAiSummary ? 'Updating summary...' : 'Refresh summary'}</span>
                </button>
              </div>

              {loadingAiSummary && !aiSummary ? (
                <div className="py-10 text-center text-xs text-slate-500 space-y-2">
                  <Sparkles className="w-6 h-6 text-purple-500 animate-spin mx-auto" />
                  <p>Preparing a summary of current complaint and service data...</p>
                </div>
              ) : aiSummary ? (
                <div className="space-y-5">
                  
                  {/* Hero Metric Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white shadow-md space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200">
                        Civic Health Index
                      </span>
                      <div className="text-3xl font-black font-mono">
                        {aiSummary.civic_health_index}/100
                      </div>
                      <p className="text-[11px] text-purple-100">
                        Composite score reflecting resolution rate & SLA adherence.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Bottleneck Department
                      </span>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {aiSummary.department_bottlenecks?.[0]?.department || 'None'}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Department carrying elevated breach density requiring resource re-allocation.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Priority Hotspot Wards
                      </span>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {aiSummary.critical_hotspots?.map(h => h.ward_id).join(', ') || 'No critical clusters'}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Wards exhibiting recurring civic infrastructure failures.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Reporting period
                      </span>
                      <div className="text-sm font-bold font-mono text-purple-600 dark:text-purple-400">
                        Current data
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Summary based on registered complaints and service updates.
                      </p>
                    </div>
                  </div>

                  {/* AI Executive Summary Assessment */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Service Overview
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                      {aiSummary.executive_overview}
                    </p>
                  </div>

                  {/* Strategic AI Recommendations */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Suggested Service Actions ({aiSummary.strategic_recommendations?.length || 0})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {aiSummary.strategic_recommendations?.map((recText, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-purple-200/80 dark:border-purple-900/60 shadow-xs space-y-1"
                        >
                          <div className="flex items-center space-x-2">
                            <span className="w-5 h-5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-[10px]">
                              {idx + 1}
                            </span>
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                              Directive #{idx + 1}
                            </h5>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                            {recText}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs text-slate-500">Generate a summary of current complaint and service data.</p>
                  <button
                    type="button"
                    onClick={loadAiSummary}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-sm transition"
                  >
                    Generate service summary
                  </button>
                </div>
              )}
            </div>

            {/* 3. GOVERNANCE ANALYTICS & TREND CHARTS */}
            <GovernanceCharts 
              analytics={analytics} 
              loading={loading} 
              theme={theme}
            />

            {/* 4. ISSUE ALLOCATION CONSOLE (Admin Can Alot Any Issue to an Indian Govt Employee) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400 shadow-xs">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Assign reported issues
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Choose an officer for each issue. High priority cases need approval as part of the same action.
                    </p>
                  </div>
                </div>

                {/* Filter and Search */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={allocationSearch}
                      onChange={(e) => setAllocationSearch(e.target.value)}
                      placeholder="Search ticket or ward..."
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <select
                    value={allocationFilterDept}
                    onChange={(e) => setAllocationFilterDept(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="ALL">All Departments</option>
                    <option value="Public Works Department (PWD)">PWD</option>
                    <option value="Municipal Sanitation Unit">Sanitation Unit</option>
                    <option value="Water Supply & Sewerage Board">Water Board</option>
                    <option value="Power Utility Board">Power Board</option>
                    <option value="Emergency Traffic & Highway Patrol">Traffic Patrol</option>
                    <option value="Horticulture & Parks Wing">Horticulture</option>
                  </select>
                </div>
              </div>

              {/* Allocation Table / Cards */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Ticket & Title</th>
                      <th className="py-2.5 px-3">Ward & Location</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3">Severity</th>
                      <th className="py-2.5 px-3">Assigned officer</th>
                      <th className="py-2.5 px-3 min-w-[280px]"></th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {allocationIncidents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No grievances found matching the current filters.
                        </td>
                      </tr>
                    ) : (
                      allocationIncidents.map((inc) => {
                        const selectedOfficerId = selectedOfficerForTicket[inc.id] ?? inc.assigned_admin_id ?? adminProfiles[0]?.id ?? '';

                        const needsApproval = inc.assignment_mode === 'MANUAL_CRITICAL_PENDING';
                        return (
                          <tr key={inc.id} className="hover:bg-slate-50 dark:hover:bg-slate-850 transition">
                            <td className="py-2.5 px-3">
                              <span className="font-mono font-bold text-sky-600 dark:text-sky-400 block text-xs">
                                {inc.ticket_number}
                              </span>
                              <span className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1 max-w-xs">
                                {inc.title}
                              </span>
                            </td>

                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                              <span className="font-semibold block">{inc.ward_id}</span>
                              <span className="text-[10px] text-slate-400 line-clamp-1 max-w-[120px]">
                                {inc.raw_location}
                              </span>
                            </td>

                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                              {inc.assigned_department}
                            </td>

                            <td className="py-2.5 px-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                                inc.severity_level === 'CRITICAL' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                                inc.severity_level === 'HIGH' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300' :
                                inc.severity_level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300' :
                                'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}>
                                {inc.severity_level} ({inc.severity_score})
                              </span>
                            </td>

                            <td className="py-2.5 px-3">
                              <select
                                value={selectedOfficerId}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value);
                                  setSelectedOfficerForTicket(prev => ({ ...prev, [inc.id]: val }));
                                }}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium"
                              >
                                {!selectedOfficerId && <option value="" disabled>Select an officer</option>}

                                {adminProfiles.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} � {p.department}{p.id === inc.assigned_admin_id ? ' (current)' : ''}
                                  </option>
                                ))}
                              </select>
                              {needsApproval && <span className="mt-1 block text-[10px] font-medium text-rose-600 dark:text-rose-400">High priority - approval needed</span>}
                            </td>

                            <td className="py-2.5 px-3 text-right">

                              <button type="button" onClick={() => handleAssignIssue(inc.id, inc.assigned_admin_id, needsApproval)} className={`px-3 py-1.5 rounded-lg text-white font-bold text-xs transition shadow-xs cursor-pointer inline-flex items-center space-x-1 ${needsApproval ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-600 hover:bg-sky-500'}`}><Check className="w-3 h-3" /><span>{needsApproval ? 'Authorize & assign' : 'Assign'}</span></button>

                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. MUNICIPAL GOVT OFFICERS DIRECTORY */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Municipal Government Officers Directory ({adminProfiles.length} Officers)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Roster of Indian engineers, sanitation supervisors, and traffic commissioners available for grievance redressal.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddAdminModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center space-x-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Register Officer / Admin</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {adminProfiles.map((p) => {
                  const loadPct = Math.round((p.current_load / p.max_capacity) * 100);
                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 hover:border-indigo-300 transition"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                            {p.name}
                          </h4>
                          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold block">
                            {p.role_title}
                          </span>
                          <span className="text-[10px] text-slate-500 block font-medium">
                            {p.department}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.is_active === 1
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        }`}>
                          {p.is_active === 1 ? 'Available' : 'Inactive'}
                        </span>
                      </div>

                      <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <p><strong>Wards:</strong> {p.assigned_wards?.join(', ') || 'All Wards'}</p>
                        <p><strong>Email:</strong> {p.email}</p>
                        <p><strong>Contact:</strong> {p.phone || '+91 98000 00000'}</p>
                      </div>

                      <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Active Load</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            {p.current_load} / {p.max_capacity} cases ({loadPct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full ${
                              loadPct > 80 ? 'bg-rose-500' : loadPct > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(5, loadPct))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* VIEW 3: CITIZEN TICKET TRACKING */}
        {currentTab === 'track' && (
          <div className="max-w-3xl mx-auto py-2">
            <TrackingModal
              initialTicket={trackTicketNumber || localStorage.getItem('civicpulse_last_ticket') || ''}
            />
          </div>
        )}

      </main>

      {/* Field Inspection & Resolution Modal */}
      {inspectIncident && (
        <ResolutionModal
          incident={inspectIncident}
          onClose={() => setInspectIncident(null)}
          onStatusUpdated={handleStatusUpdated}
        />
      )}

      {/* Admin Login Modal (Gmail & Password Authentication) */}
      <AdminLoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      {/* Add New Admin / Officer Modal */}
      <AddAdminModal
        isOpen={isAddAdminModalOpen}
        onClose={() => setIsAddAdminModalOpen(false)}
        onAdminAdded={handleAdminAdded}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3.5 text-center text-xs text-slate-500 dark:text-slate-400 transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <span>
            CivicPulse &bull; Civic issue reporting and resolution tracking
          </span>
          <span className="text-[11px]">
            FastAPI &bull; React 19 Vite &bull; Tailwind CSS &bull; Leaflet &bull; Recharts
          </span>
        </div>
      </footer>

    </div>
  );
};

export default App;
