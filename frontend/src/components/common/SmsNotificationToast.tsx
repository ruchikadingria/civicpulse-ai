import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  X, 
  Send, 
  CheckCheck, 
  ShieldCheck, 
  User, 
  Clock,
  Radio,
  ExternalLink
} from 'lucide-react';
import type { SmsDispatch } from '../../types';

interface SmsNotificationToastProps {
  latestSms: SmsDispatch | null;
  onClose: () => void;
  onOpenSmsDrawer?: () => void;
}

export const SmsNotificationToast: React.FC<SmsNotificationToastProps> = ({
  latestSms,
  onClose,
  onOpenSmsDrawer
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (latestSms) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
      }, 9000);
      return () => clearTimeout(timer);
    }
  }, [latestSms]);

  if (!visible || !latestSms) return null;

  const isAdmin = latestSms.recipient_role === 'ADMIN';

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm sm:max-w-md w-full animate-bounce-in shadow-2xl">
      <div className="bg-slate-900/95 dark:bg-black/95 text-white backdrop-blur-md rounded-2xl border-2 border-emerald-500/80 p-4 shadow-emerald-500/20 space-y-3">
        
        {/* Header: Simulated Telecom Push Alert */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
              <Smartphone className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-extrabold text-xs tracking-wide text-emerald-400 uppercase">
                  DLT Telecom SMS Dispatch
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-1.5 py-0.2 rounded font-bold">
                  SENT
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                Airtel/Jio Telecom Route &bull; Gateway ID: {latestSms.gateway_id || 'DLT-GOV-9821'}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              setVisible(false);
              onClose();
            }}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Recipient Information Badge */}
        <div className="flex items-center justify-between bg-slate-800/80 rounded-xl px-3 py-2 text-xs">
          <div className="flex items-center space-x-2">
            {isAdmin ? (
              <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
            ) : (
              <User className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <div>
              <div className="font-bold text-white text-xs">
                To: {latestSms.recipient_name}
              </div>
              <div className="font-mono text-[11px] text-slate-300">
                {latestSms.phone_number}
              </div>
            </div>
          </div>

          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            isAdmin ? 'bg-indigo-900/80 text-indigo-200 border border-indigo-700' : 'bg-sky-900/80 text-sky-200 border border-sky-700'
          }`}>
            {isAdmin ? 'Admin Officer Phone' : 'Citizen Phone'}
          </span>
        </div>

        {/* SMS Message Body */}
        <div className="bg-slate-950/90 rounded-xl p-3 border border-slate-800">
          <p className="text-xs text-slate-200 leading-relaxed font-sans">
            "{latestSms.message}"
          </p>
        </div>

        {/* Footer info & view all button */}
        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
          <div className="flex items-center space-x-1">
            <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Delivered via Mobile Telecom Carrier</span>
          </div>

          {onOpenSmsDrawer && (
            <button
              onClick={() => {
                setVisible(false);
                onOpenSmsDrawer();
              }}
              className="text-emerald-400 hover:text-emerald-300 font-semibold underline flex items-center space-x-1 cursor-pointer"
            >
              <span>View All SMS Logs</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
