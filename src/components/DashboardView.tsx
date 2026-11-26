import React from 'react';
import {
  ActiveTab,
  AppUser,
  SchoolDatabase,
} from '../types';
import { WhatsAppIcon } from './WhatsAppIcon';
import { generateAbsenteeMessage, openWhatsAppChat } from '../services/whatsapp';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FolderArchive,
  GraduationCap,
  KeyRound,
  PlusCircle,
  Receipt,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';

interface DashboardViewProps {
  db: SchoolDatabase;
  currentUser?: AppUser | null;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenNewStudentModal: () => void;
  onOpenRecordFeeModal: () => void;
  onDownloadBackup?: () => void;
  onOpenDesktopGuide?: () => void;
  onOpenChangePassword?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  currentUser,
  setActiveTab,
  onOpenNewStudentModal,
  onOpenRecordFeeModal,
  onOpenChangePassword,
}) => {
  const { students, staff, attendance, fees, settings, studentFeeConfigs } = db;
  const isTeacher = currentUser?.role === 'teacher';

  // Compute metrics
  const totalStudents = students.filter((s) => s.status === 'Active').length;
  const totalStaff = staff.filter((s) => s.status === 'Active').length;

  // Unique classes
  const classesSet = new Set(students.map((s) => s.classGrade));
  const totalClasses = classesSet.size || 1;

  // Today's attendance
  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecords = attendance.filter((a) => a.date === todayStr);
  const presentCount = todayRecords.filter(
    (a) => a.status === 'Present' || a.status === 'Late'
  ).length;
  const attendanceRate =
    todayRecords.length > 0 ? Math.round((presentCount / todayRecords.length) * 100) : 100;

  // Today's absentees
  const todayAbsentees = todayRecords
    .filter((a) => a.status === 'Absent')
    .map((a) => {
      const student = students.find((s) => s.id === a.studentId);
      return {
        record: a,
        student,
      };
    })
    .filter((item) => item.student !== undefined);

  // Financials
  const totalFeesCollected = fees.reduce((sum, f) => sum + f.amount, 0);

  // Expected fees sum
  const totalExpectedFees = students.reduce((sum, s) => {
    return sum + (studentFeeConfigs[s.id] || 24000);
  }, 0);

  const totalOutstandingFees = Math.max(0, totalExpectedFees - totalFeesCollected);

  // Total DB records for storage audit
  const totalRecords =
    students.length +
    staff.length +
    attendance.length +
    fees.length +
    db.exams.length +
    db.timetable.length;

  return (
    <div className="space-y-6">
      {/* Offline Desktop Status Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-blue-800/40 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0 shadow-inner">
            <WifiOff className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">
                Offline Desktop Environment Active
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                100% Offline Safe
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              All records are stored on your local drive (<span className="text-amber-300 font-mono">{totalRecords} records</span>). No internet needed to admit students, mark roll calls, or print receipts.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Metric 1: Students */}
        <div
          onClick={() => setActiveTab('students')}
          className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-blue-500/50 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Enrolled Students</span>
            <GraduationCap className="w-4 h-4 text-blue-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-black text-white">{totalStudents}</div>
          <div className="text-[11px] text-blue-400 mt-1 flex items-center gap-1 font-medium">
            <span>Across {totalClasses} classes</span>
          </div>
        </div>

        {/* Metric 2: Teachers */}
        <div
          onClick={() => setActiveTab('staff')}
          className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-indigo-500/50 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Faculty & Staff</span>
            <Users className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-black text-white">{totalStaff}</div>
          <div className="text-[11px] text-indigo-400 mt-1 flex items-center gap-1 font-medium">
            <span>Full-time educators</span>
          </div>
        </div>

        {/* Metric 3: Attendance */}
        <div
          onClick={() => setActiveTab('attendance')}
          className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-emerald-500/50 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Today's Attendance</span>
            <CalendarCheck2 className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-black text-white">{attendanceRate}%</div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3 h-3" />
            <span>{presentCount} Present today</span>
          </div>
        </div>

        {/* Metric 4 & 5: Fee Collections & Pending Dues (Admin Only) */}
        {!isTeacher ? (
          <>
            <div
              onClick={() => setActiveTab('fees')}
              className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-teal-500/50 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Fee Collections</span>
                <Receipt className="w-4 h-4 text-teal-400 group-hover:scale-110 transition" />
              </div>
              <div className="text-2xl font-black text-white truncate font-mono">
                {settings.currency}
                {totalFeesCollected >= 1000 ? `${(totalFeesCollected / 1000).toFixed(1)}k` : totalFeesCollected}
              </div>
              <div className="text-[11px] text-teal-400 mt-1 flex items-center gap-1 font-medium">
                <TrendingUp className="w-3 h-3" />
                <span>{fees.length} Total Receipts</span>
              </div>
            </div>

            <div
              onClick={() => setActiveTab('fees')}
              className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-amber-500/50 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Outstanding Dues</span>
                <AlertCircle className="w-4 h-4 text-amber-400 group-hover:scale-110 transition" />
              </div>
              <div className="text-2xl font-black text-amber-400 truncate font-mono">
                {settings.currency}
                {totalOutstandingFees >= 1000 ? `${(totalOutstandingFees / 1000).toFixed(1)}k` : totalOutstandingFees}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-medium">
                <span>Uncollected balance</span>
              </div>
            </div>
          </>
        ) : (
          <div
            onClick={() => setActiveTab('attendance')}
            className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-emerald-500/50 transition cursor-pointer group"
          >
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>My Class Absentees</span>
              <CalendarCheck2 className="w-4 h-4 text-rose-400 group-hover:scale-110 transition" />
            </div>
            <div className="text-2xl font-black text-rose-400 font-mono">
              {todayRecords.filter((a) => a.status === 'Absent').length}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-medium">
              <span>Marked absent today</span>
            </div>
          </div>
        )}

        {/* Metric 6: Exams & Reports */}
        <div
          onClick={() => setActiveTab('exams')}
          className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-purple-500/50 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Exam Gradebook</span>
            <FileSpreadsheet className="w-4 h-4 text-purple-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-black text-white">{db.exams.length}</div>
          <div className="text-[11px] text-purple-400 mt-1 font-medium">
            <span>Reports generated</span>
          </div>
        </div>
      </div>

      {/* Quick Launch Buttons */}
      <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
          Fast Actions:
        </span>
        {!isTeacher && (
          <button
            onClick={onOpenNewStudentModal}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/20 transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Admission</span>
          </button>
        )}
        <button
          onClick={() => setActiveTab('attendance')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition active:scale-95"
        >
          <CalendarCheck2 className="w-4 h-4 text-emerald-400" />
          <span>Take Daily Attendance</span>
        </button>
        {!isTeacher && (
          <button
            onClick={onOpenRecordFeeModal}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition active:scale-95"
          >
            <Receipt className="w-4 h-4 text-teal-400" />
            <span>Record Fee Payment</span>
          </button>
        )}
        <button
          onClick={() => setActiveTab('exams')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition active:scale-95"
        >
          <FileSpreadsheet className="w-4 h-4 text-purple-400" />
          <span>Enter / Review Marks</span>
        </button>
        {!isTeacher && (
          <button
            onClick={() => setActiveTab('timetable')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition active:scale-95"
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Class Schedules</span>
          </button>
        )}
        {!isTeacher && (
          <button
            onClick={() => setActiveTab('whatsapp')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 text-xs font-semibold border border-emerald-500/40 transition active:scale-95 shadow-sm"
          >
            <WhatsAppIcon className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp Alerts Hub</span>
          </button>
        )}
        {!isTeacher && (
          <button
            onClick={() => setActiveTab('curriculum')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 text-xs font-semibold border border-indigo-500/40 transition active:scale-95 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>Curriculum Master</span>
          </button>
        )}
        {onOpenChangePassword && (
          <button
            onClick={onOpenChangePassword}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition active:scale-95 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-amber-400" />
            <span>Change {isTeacher ? 'My' : 'Account'} Password</span>
          </button>
        )}
      </div>

      {/* Main Grid: Today's Absentees & Recent Students */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Today's Absent Students Alert Box */}
        <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs">
                {todayAbsentees.length}
              </div>
              <h3 className="font-bold text-white text-sm">
                Today's Absent Students Follow-up
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('attendance')}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium"
            >
              Full Register →
            </button>
          </div>

          {todayAbsentees.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
              <span>Full attendance recorded today! No students marked absent.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {todayAbsentees.map(({ student, record }) => (
                <div
                  key={record.id}
                  className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <h5 className="font-bold text-slate-200">{student?.name}</h5>
                    <p className="text-[11px] text-slate-400">
                      {student?.classGrade} ({student?.section}) • Roll {student?.rollNo}
                    </p>
                    {record.notes && (
                      <p className="text-[10px] text-amber-400/90 italic mt-0.5">
                        Note: {record.notes}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-semibold border border-rose-500/30">
                      Absent
                    </span>
                    <button
                      onClick={() => {
                        if (student) {
                          const today = new Date().toISOString().split('T')[0];
                          const msg = generateAbsenteeMessage({
                            student,
                            date: today,
                            settings: db.settings,
                          });
                          openWhatsAppChat(
                            student.guardianPhone,
                            msg,
                            db.settings.whatsappCountryCode || '91',
                            'scholar_whatsapp_tab',
                            db.settings.whatsappRoute || 'web'
                          );
                        }
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-medium transition active:scale-95"
                      title="Send WhatsApp Absent Notice to Parent"
                    >
                      <WhatsAppIcon className="w-3 h-3 text-emerald-400" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Recent Admissions Directory */}
        <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-400" />
              Recent Student Admissions
            </h3>
            {!isTeacher ? (
              <button
                onClick={() => setActiveTab('students')}
                className="text-xs text-blue-400 hover:text-blue-300 font-medium"
              >
                View All ({students.length}) →
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('attendance')}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
              >
                Go to Attendance →
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {students.slice(0, 5).map((std) => (
              <div
                key={std.id}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs hover:border-slate-700 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-300 flex items-center justify-center font-bold text-xs">
                    {std.name.charAt(0)}
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-200">{std.name}</h5>
                    <p className="text-[11px] text-slate-400">
                      {std.classGrade} ({std.section}) • Adm: <span className="font-mono text-slate-300">{std.admissionNo}</span>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-semibold">
                    {std.status}
                  </span>
                  <p className="text-[10px] text-slate-500 mt-0.5">{std.admissionDate}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
