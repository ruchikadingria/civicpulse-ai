import React from 'react';
import { CheckCircle2, Copy, ExternalLink, LoaderCircle, Phone } from 'lucide-react';
import type { ComplaintSubmissionResponse } from '../../types';

interface SubmissionStepperProps {
  isLoading: boolean;
  response: ComplaintSubmissionResponse | null;
  onTrack: (ticketNumber: string) => void;
  onReset: () => void;
}

export const SubmissionStepper: React.FC<SubmissionStepperProps> = ({
  isLoading,
  response,
  onTrack,
  onReset,
}) => {
  const [copied, setCopied] = React.useState(false);

  const copyTicket = async (ticket: string) => {
    await navigator.clipboard.writeText(ticket);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-white p-6 shadow-sm dark:border-sky-900 dark:bg-slate-900" role="status" aria-live="polite">
        <LoaderCircle className="h-5 w-5 animate-spin text-sky-600" />
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Submitting your report</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Please wait while we register your complaint.</p>
        </div>
      </div>
    );
  }

  if (!response) return null;

  const { incident, is_duplicate, parent_ticket } = response;
  const emergencyContacts = response.emergency_contacts || response.pipeline_trace?.[0]?.output?.emergency_dispatch;

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {emergencyContacts?.length > 0 && (
        <div className="space-y-2 rounded-xl bg-rose-50 p-4 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <h3 className="text-sm font-bold">Emergency assistance</h3>
          <p className="text-xs">If anyone is in immediate danger, contact emergency services directly.</p>
          <div className="flex flex-wrap gap-2">
            {emergencyContacts.map((contact: { name: string; number: string }, index: number) => (
              <a key={`${contact.number}-${index}`} href={`tel:${contact.number}`} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-slate-900 dark:text-rose-300">
                <Phone className="h-3.5 w-3.5" />{contact.name}: {contact.number}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className={`flex items-start gap-2 rounded-xl border p-3.5 ${is_duplicate ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200' : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'}`}>
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <h3 className="text-sm font-bold">{is_duplicate ? `Added to existing report ${parent_ticket || ''}` : 'Your complaint has been registered'}</h3>
          <p className="mt-1 text-xs">{response.message || `Assigned to ${incident.assigned_department}.`}</p>
        </div>
      </div>

      <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Reference number</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-black tracking-wide text-sky-700 dark:text-sky-300">{incident.ticket_number}</span>
              <button type="button" onClick={() => void copyTicket(incident.ticket_number)} className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" aria-label="Copy reference number">
                <Copy className="h-3.5 w-3.5" />
              </button>
              {copied && <span className="text-xs text-emerald-700">Copied</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => onTrack(incident.ticket_number)} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500">
              Track report <ExternalLink className="h-3 w-3" />
            </button>
            <button type="button" onClick={onReset} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">New report</button>
          </div>
        </div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{incident.title}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded bg-slate-200 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{incident.status}</span>
          <span className="rounded bg-slate-200 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{incident.assigned_department}</span>
          <span className="rounded bg-slate-200 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{incident.ward_id}: {incident.ward_name}</span>
          <span className="rounded bg-slate-200 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">Target response: {incident.sla_hours} hours</span>
        </div>
      </div>
    </div>
  );
};
