import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  User, 
  Eye, 
  Phone, 
  LifeBuoy, 
  ShieldCheck, 
  Gauge, 
  Activity,
  Check
} from 'lucide-react';
import type { Incident } from '../../types';
import { api } from '../../services/api';

interface ResolutionModalProps {
  incident: Incident;
  onClose: () => void;
  onStatusUpdated: (updated: Incident) => void;
}

export const ResolutionModal: React.FC<ResolutionModalProps> = ({
  incident,
  onClose,
  onStatusUpdated
}) => {
  const [status, setStatus] = useState<string>(incident.status);
  const [notes, setNotes] = useState<string>(incident.resolution_notes || incident.work_notes || '');
  const [resolvedBy, setResolvedBy] = useState<string>(incident.resolved_by || incident.assigned_admin_name || 'Field Officer');
  const [progressPct, setProgressPct] = useState<number>(incident.progress_percentage || (incident.status === 'RESOLVED' ? 100 : incident.status === 'IN_PROGRESS' ? 50 : 0));
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCriticalPending = incident.assignment_mode === 'MANUAL_CRITICAL_PENDING' || (incident.severity_level === 'CRITICAL' && incident.status === 'SUBMITTED');

  const handleAuthorizeCritical = async () => {
    setApproving(true);
    setError(null);
    try {
      const updated = await api.approveCriticalAssignment({
        incident_id: incident.id,
        approved_by: "Municipal Executive Officer (Admin)",
        approval_notes: "Critical priority authorized for immediate field emergency dispatch."
      });
      onStatusUpdated(updated);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to authorize emergency dispatch.");
    } finally {
      setApproving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const updated = await api.updateWorkProgress({
        incident_id: incident.id,
        progress_percentage: progressPct,
        work_notes: notes,
        updated_by: resolvedBy,
        mark_resolved: status === 'RESOLVED' || progressPct === 100
      });
      onStatusUpdated(updated);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to update incident progress.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-xl relative max-h-[90vh] overflow-y-auto transition-colors space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] uppercase font-bold text-slate-500">Municipal Admin Operations</span>
              <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                {incident.ticket_number}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                ✓ {incident.verification_status || 'VERIFIED'}
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 font-['Outfit']">
              {incident.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 🚨 CRITICAL HYBRID AUTHORIZATION BANNER */}
        {isCriticalPending && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                <span>Executive Admin Dispatch Authorization Required</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-600 text-white font-bold">
                {incident.severity_level} ({incident.severity_score}/100)
              </span>
            </div>
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              Under the <strong>Hybrid Assignment Protocol</strong>, high/critical hazards require manual Admin sign-off before field crews mobilize.
            </p>
            <button
              type="button"
              onClick={handleAuthorizeCritical}
              disabled={approving}
              className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{approving ? 'Authorizing Dispatch...' : 'Authorize Immediate Emergency Dispatch'}</span>
            </button>
          </div>
        )}

        {/* Incident Summary Info */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-slate-500 block text-[10px]">Location</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">{incident.raw_location}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Department</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{incident.assigned_department}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Assigned Officer</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {incident.assigned_admin_name || 'Central Dispatch'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Severity</span>
            <span className="font-bold text-sky-600 dark:text-sky-400">
              {incident.severity_score}/100 ({incident.severity_level})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Target SLA</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{incident.sla_hours}h</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Remediation Progress</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {progressPct}% Completed
            </span>
          </div>
        </div>

        {/* Emergency Hotlines Dispatch (if active emergency) */}
        {incident.emergency_contacts && incident.emergency_contacts.length > 0 && (
          <div className="p-3.5 rounded-xl bg-rose-600 text-white shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 font-bold text-xs">
                <LifeBuoy className="w-3.5 h-3.5 animate-spin" />
                <span>Life-Safety Emergency Contacts</span>
              </div>
              <span className="text-[10px] bg-rose-900 px-2 py-0.5 rounded font-mono font-bold">
                EMERGENCY DESK
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {incident.emergency_contacts.map((c, i) => (
                <a
                  key={i}
                  href={`tel:${c.number}`}
                  className="px-2.5 py-1 rounded bg-white text-rose-700 font-bold text-xs flex items-center space-x-1 hover:bg-rose-50 transition shadow-xs"
                >
                  <Phone className="w-3 h-3" />
                  <span>{c.name}: <u>{c.number}</u></span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Work Progress Monitoring & Resolution Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Interactive Progress Slider (Agent 10) */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                <Activity className="w-3.5 h-3.5 text-sky-600" />
                <span>Remediation Progress Percentage: <strong className="text-sky-600 dark:text-sky-400 font-mono text-sm">{progressPct}%</strong></span>
              </label>
              <span className="text-[10px] text-slate-400 font-semibold">
                {progressPct === 100 ? 'Fully Resolved' : progressPct >= 50 ? 'Underway' : 'Mobilizing'}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={25}
              value={progressPct}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setProgressPct(val);
                if (val === 100) setStatus('RESOLVED');
                else if (val > 0) setStatus('IN_PROGRESS');
              }}
              className="w-full accent-sky-600 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span onClick={() => { setProgressPct(0); setStatus('SUBMITTED'); }} className="cursor-pointer hover:text-sky-500">0% (Queued)</span>
              <span onClick={() => { setProgressPct(25); setStatus('IN_PROGRESS'); }} className="cursor-pointer hover:text-sky-500">25% (Site Inspected)</span>
              <span onClick={() => { setProgressPct(50); setStatus('IN_PROGRESS'); }} className="cursor-pointer hover:text-sky-500">50% (Work Ongoing)</span>
              <span onClick={() => { setProgressPct(75); setStatus('IN_PROGRESS'); }} className="cursor-pointer hover:text-sky-500">75% (Final Testing)</span>
              <span onClick={() => { setProgressPct(100); setStatus('RESOLVED'); }} className="cursor-pointer hover:text-emerald-500 font-bold">100% (Resolved)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Field Officer / Administrative Responder
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                <User className="w-3.5 h-3.5" />
              </div>
              <input
                type="text"
                required
                value={resolvedBy}
                onChange={(e) => setResolvedBy(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Progress & Field Audit Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g., Asphalt repair crew completed patching; barricades cleared."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{loading ? 'Saving...' : 'Update Progress & Notify'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
