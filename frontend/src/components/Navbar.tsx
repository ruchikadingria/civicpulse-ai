import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  BarChart3, 
  Search, 
  Sun,
  Moon,
  Bell,
  ShieldCheck,
  LogOut
} from 'lucide-react';
import type { Notification } from '../types';

interface NavbarProps {
  currentTab: 'citizen' | 'dashboard' | 'track';
  setCurrentTab: (tab: 'citizen' | 'dashboard' | 'track') => void;
  activeCount: number;
  breachedCount: number;
  onReseed?: () => void;
  isReseeding?: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  userRole: 'citizen' | 'admin';
  onToggleRole: (role: 'citizen' | 'admin') => void;
  notifications: Notification[];
  onMarkNotificationRead: (id: number) => void;
  onMarkAllNotificationsRead: () => void;
  adminUser?: { name: string; email: string; role_title?: string; department?: string } | null;
  onOpenAdminLogin: () => void;
  onAdminLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  activeCount,
  breachedCount,
  theme,
  onToggleTheme,
  userRole,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  adminUser,
  onOpenAdminLogin,
  onAdminLogout,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter(n => n.is_read === 0).length;

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-y-2 py-2">
          
          {/* Logo & Brand */}
          <div 
            className="flex items-center space-x-3 cursor-pointer select-none" 
            onClick={() => setCurrentTab('citizen')}
          >
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-sky-600 text-white shadow-md shadow-sky-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-['Outfit']">
                  CivicPulse
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-400 border border-sky-200 dark:border-sky-800">
                  Smart City
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Grievance & Civic Redressal System
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {userRole === 'citizen' && <>
              <button onClick={() => setCurrentTab('citizen')} className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${currentTab === 'citizen' ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
                <MapPin className="w-3.5 h-3.5" /><span>Report Issue</span>
              </button>
              <button onClick={() => setCurrentTab('track')} className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${currentTab === 'track' ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
                <Search className="w-3.5 h-3.5" /><span>Track Ticket</span>
              </button>
            </>}
            {userRole === 'admin' && (
              <button onClick={() => setCurrentTab('dashboard')} className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${currentTab === 'dashboard' ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
                <BarChart3 className="w-3.5 h-3.5" /><span>Admin dashboard</span>
                {breachedCount > 0 && <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-rose-500 text-white">{breachedCount}</span>}
              </button>
            )}
          </nav>

          {/* Right Action Group: Modes, Alerts, Theme, and Far Top-Right Admin / Citizen Mode */}
          <div className="flex items-center space-x-2 sm:space-x-3">

            {/* Notification Bell with In-App Alerts Drawer */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(prev => !prev)}
                title="In-App Notifications"
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition cursor-pointer"
              >
                <Bell className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white font-mono font-bold text-[9px] flex items-center justify-center animate-bounce">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Drawer */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-4 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-2">
                      <Bell className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {userRole === 'admin' ? 'Admin Dispatch & SLA Alerts' : 'Citizen Grievance Updates'}
                      </h4>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={onMarkAllNotificationsRead}
                        className="text-[10px] text-sky-600 dark:text-sky-400 hover:underline font-semibold"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => n.is_read === 0 && onMarkNotificationRead(n.id)}
                          className={`p-2.5 rounded-xl border text-xs transition cursor-pointer ${
                            n.is_read === 0
                              ? 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-slate-800 dark:text-slate-200'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 opacity-80'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-[11px] truncate">{n.title}</span>
                            <span className="text-[9px] font-mono text-slate-400">
                              {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed">{n.message}</p>
                          {n.ticket_number && (
                            <span className="inline-block mt-1 font-mono font-bold text-[10px] text-sky-600 dark:text-sky-400">
                              #{n.ticket_number}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {/* Theme Toggle Button */}
            <button
              onClick={onToggleTheme}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition active:scale-95 cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-slate-700" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>

            {/* TOP RIGHT CORNER: Admin Name & Citizen Mode Switcher */}
            {userRole === 'admin' ? (
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200 dark:border-slate-800 min-w-0">
                {/* Admin Name Profile Badge */}
                <div 
                  className="flex items-center space-x-2 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-xs shadow-xs"
                  title={`Logged in as ${adminUser?.name || 'Municipal Admin'} (${adminUser?.email || 'admin@gmail.com'})`}
                >
                  <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {(adminUser?.name || 'A').charAt(0)}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="font-bold text-indigo-950 dark:text-indigo-200 text-xs leading-none max-w-[130px] truncate">
                      {adminUser?.name || 'Er. Rajesh Sharma'}
                    </span>
                    <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 mt-0.5 leading-none">
                      Admin
                    </span>
                  </div>
                </div>

                {/* Switch to Citizen Mode Button */}
                <button
                  type="button"
                  onClick={onAdminLogout}
                  title="Logout from Admin Mode and return to Citizen view"
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200 dark:border-slate-700 transition active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Exit admin</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center pl-2 border-l border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition active:scale-95 cursor-pointer"
                  title="Switch to Admin Mode (Requires Gmail & Password authentication)"
                >
                  <ShieldCheck className="w-4 h-4 text-white" />
                  <span>Switch to Admin Mode</span>
                </button>
              </div>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};
