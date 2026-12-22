import React, { useState } from 'react';
import { 
  Smartphone, 
  X, 
  ShieldCheck, 
  User, 
  CheckCheck, 
  Radio, 
  Filter,
  Search,
  Clock
} from 'lucide-react';
import type { SmsDispatch } from '../../types';

interface SmsLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  smsLogs: SmsDispatch[];
}

export const SmsLogsModal: React.FC<SmsLogsModalProps> = ({
  isOpen,
  onClose,
  smsLogs
}) => {
  const [filterRole, setFilterRole] = useState<'ALL' | 'ADMIN' | 'CITIZEN'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const filteredLogs = smsLogs.filter(log => {
    if (filterRole !== 'ALL' && log.recipient_role !== filterRole) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        log.recipient_name.toLowerCase().includes(q) ||
        log.phone_number.toLowerCase().includes(q) ||
        (log.ticket_number && log.ticket_number.toLowerCase().includes(q)) ||
        log.message.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-['Outfit']">
                  Telecom Mobile SMS Gateway Log
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Airtel/Jio Route
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audited record of automatic SMS alerts sent to government admins & citizens
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setFilterRole('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterRole === 'ALL'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              All Dispatches ({smsLogs.length})
            </button>
            <button
              onClick={() => setFilterRole('ADMIN')}
              className={`flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterRole === 'ADMIN'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Allotments</span>
            </button>
            <button
              onClick={() => setFilterRole('CITIZEN')}
              className={`flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterRole === 'CITIZEN'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Citizen Updates</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search phone, ticket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500 w-44"
            />
          </div>
        </div>

        {/* SMS List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              <Smartphone className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2 opacity-60" />
              <p>No SMS logs found matching the filter.</p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isAdmin = log.recipient_role === 'ADMIN';
              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 shadow-xs space-y-2 hover:border-slate-300 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <div className={`p-1.5 rounded-lg ${
                        isAdmin ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400' : 'bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400'
                      }`}>
                        {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            {log.recipient_name}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            ({log.phone_number})
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Gateway: {log.gateway_id || 'DLT-GOV-98214'} &bull; {new Date(log.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {log.ticket_number && (
                        <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          #{log.ticket_number}
                        </span>
                      )}
                      <span className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-[10px] border border-emerald-200 dark:border-emerald-800">
                        <CheckCheck className="w-3 h-3 text-emerald-600" />
                        <span>DELIVERED</span>
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 leading-relaxed font-sans">
                    {log.message}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Official Telecom TRAI / DLT Compliant SMS Route</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-semibold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
