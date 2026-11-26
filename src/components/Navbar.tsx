import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  AppUser,
  SchoolSettings,
} from '../types';
import {
  BookOpen,
  CalendarCheck2,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { WhatsAppIcon } from './WhatsAppIcon';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  settings: SchoolSettings;
  currentUser: AppUser | null;
  onLogout: () => void;
  onOpenBackup?: () => void;
  onOpenDesktopGuide?: () => void;
  onOpenSettings: () => void;
  onOpenChangePassword?: () => void;
  themeMode?: 'day' | 'night';
  onToggleThemeMode?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  settings,
  currentUser,
  onLogout,
  onOpenSettings,
  onOpenChangePassword,
  themeMode = 'night',
  onToggleThemeMode,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const isTeacher = currentUser?.role === 'teacher';

  const [navTime, setNavTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNavTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const navTimeStr = navTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const navDateStr = navTime.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const allNavItems: { id: ActiveTab; label: string; icon: React.ReactNode; allowedForTeacher: boolean }[] = [
    { id: 'dashboard', label: isTeacher ? 'My Overview' : 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, allowedForTeacher: true },
    { id: 'students', label: 'Students', icon: <GraduationCap className="w-4 h-4" />, allowedForTeacher: false },
    { id: 'attendance', label: 'Attendance', icon: <CalendarCheck2 className="w-4 h-4" />, allowedForTeacher: true },
    { id: 'fees', label: 'Fees & Billing', icon: <Receipt className="w-4 h-4" />, allowedForTeacher: false },
    { id: 'exams', label: 'Exams & Reports', icon: <FileSpreadsheet className="w-4 h-4" />, allowedForTeacher: true },
    { id: 'whatsapp', label: 'WhatsApp & SMS', icon: <WhatsAppIcon className="w-4 h-4 text-emerald-400" />, allowedForTeacher: false },
    { id: 'curriculum', label: 'Classes & Subjects', icon: <BookOpen className="w-4 h-4" />, allowedForTeacher: false },
    { id: 'staff', label: 'Staff & Faculty', icon: <Users className="w-4 h-4" />, allowedForTeacher: false },
    { id: 'timetable', label: 'Timetable', icon: <Clock className="w-4 h-4" />, allowedForTeacher: false },
    { id: 'settings', label: 'Offline Vault', icon: <Settings className="w-4 h-4" />, allowedForTeacher: false },
  ];

  const visibleNavItems = allNavItems.filter((item) => (!isTeacher ? true : item.allowedForTeacher));

  return (
    <header className="no-print sticky top-0 z-40 bg-slate-900/95 border-b border-slate-800 backdrop-blur-md">
      {/* Top Application Bar */}
      <div className="px-4 lg:px-6 py-2.5 flex items-center justify-between border-b border-slate-800/60 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-amber-500 p-0.5 shadow-lg shadow-blue-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center">
              <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-amber-400 text-sm tracking-wider">
                {settings.logoText || 'SCH'}
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-white tracking-tight text-base sm:text-lg flex items-center gap-1.5">
                {settings.name}
              </h1>
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                100% Offline Desktop Mode
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block truncate max-w-md">
              Academic Session: <span className="text-slate-300 font-medium">{settings.academicYear}</span> • Local Persistent Storage
            </p>
          </div>
        </div>

        {/* Right side utility buttons & User Profile */}
        <div className="flex items-center gap-2">
          {/* Day (White) / Night (Black) Panel Mode Switcher */}
          {onToggleThemeMode && (
            <button
              type="button"
              onClick={onToggleThemeMode}
              title={
                themeMode === 'day'
                  ? 'Switch to Night Mode (Black Panels)'
                  : 'Switch to Day Mode (White Panels)'
              }
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-850/90 hover:bg-slate-800 border border-slate-750/90 text-xs font-semibold text-slate-200 shadow-sm transition active:scale-95 cursor-pointer"
            >
              {themeMode === 'day' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Night (Black)</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Day (White)</span>
                </>
              )}
            </button>
          )}

          {/* Real-time Present Clock Badge */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-850/90 border border-slate-750/90 text-xs text-slate-300 shadow-sm">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono text-slate-200 font-medium text-xs tracking-tight">{navTimeStr}</span>
            <span className="w-1 h-1 rounded-full bg-slate-600" />
            <span className="text-[11px] text-slate-400">{navDateStr}</span>
          </div>

          {/* User Session Profile Badge */}
          {currentUser && (
            <div className="flex items-center gap-2 bg-slate-850 border border-slate-750 rounded-xl p-1 pl-2.5 shadow-sm">
              <div className="flex items-center gap-1.5">
                {isTeacher ? (
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                )}
                <div className="hidden sm:block text-left pr-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-bold tracking-wide ${
                      isTeacher
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    }`}
                  >
                    {isTeacher ? 'Teacher' : 'Admin'}
                  </span>
                </div>
              </div>

              {onOpenChangePassword && (
                <button
                  type="button"
                  onClick={onOpenChangePassword}
                  title="Change Password"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/20 text-slate-300 hover:text-blue-300 text-xs font-medium border border-slate-700/80 hover:border-blue-500/40 transition active:scale-95 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Change Password</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                title="Sign out of current session"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-xs font-medium border border-slate-700/80 hover:border-rose-500/40 transition active:scale-95 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="px-4 lg:px-6 flex items-center justify-between gap-1 overflow-x-auto py-1 scrollbar-none">
        <div className="flex items-center gap-1">
          {visibleNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>

        {isTeacher && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs shrink-0">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Teacher Mode: Attendance & Exams Access</span>
          </div>
        )}
      </div>
    </header>
  );
};
